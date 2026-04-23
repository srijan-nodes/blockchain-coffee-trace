param(
  [int]$waitSeconds = 60
)

function Stop-ExistingProcesses {
  Write-Host "Stopping existing dev processes that may conflict (Hardhat, Vite, npm dev)..."
  try {
    # Kill processes listening on port 8545
    $conns = Get-NetTCPConnection -LocalPort 8545 -State Listen -ErrorAction SilentlyContinue
    foreach($c in $conns){
      $pid = $c.OwningProcess
      if($pid){
        Write-Host "Stopping process $pid listening on 8545"
        Stop-Process -Id $pid -Force -ErrorAction SilentlyContinue
      }
    }

    # Kill processes whose command line contains common dev commands
    $patterns = @('hardhat','npx hardhat','vite','npm run dev')
    $procs = Get-CimInstance Win32_Process
    foreach($p in $procs){
      $cmd = $p.CommandLine
      if(-not $cmd){ $cmd = "" }
      $lc = $cmd.ToLower()
      foreach($pat in $patterns){
        if($lc -match $pat){
          Write-Host "Stopping PID $($p.ProcessId): $cmd"
          Stop-Process -Id $p.ProcessId -Force -ErrorAction SilentlyContinue
          break
        }
      }
    }
  } catch {
    Write-Warning "Cleanup encountered errors: $_"
  }
}

# perform cleanup first to avoid EADDRINUSE
Stop-ExistingProcesses

Write-Host "Starting Hardhat node in a new window..."
Start-Process -FilePath "cmd.exe" -ArgumentList "/k","npx hardhat node" -WindowStyle Normal

Write-Host "Waiting for Hardhat RPC on 127.0.0.1:8545..."
$start = Get-Date
while (-not (Test-NetConnection -ComputerName '127.0.0.1' -Port 8545 -WarningAction SilentlyContinue).TcpTestSucceeded) {
  if ((Get-Date) - $start -gt (New-TimeSpan -Seconds $waitSeconds)) {
    Write-Error "Timed out waiting for Hardhat node."
    exit 1
  }
  Start-Sleep -Seconds 1
}
Write-Host "Hardhat RPC is up."

Write-Host "Deploying contracts to localhost..."
# deploy to running node
npx hardhat run --network localhost scripts/deploy.ts

Write-Host "Funding accounts..."
npx hardhat run --network localhost scripts/fund-accounts.ts

Write-Host "Starting frontend dev server in a new window..."
Start-Process -FilePath "cmd.exe" -ArgumentList "/k","cd frontend && npm run dev" -WindowStyle Normal

Write-Host "All started. Open the frontend (likely http://localhost:5173) or check the new windows for logs."