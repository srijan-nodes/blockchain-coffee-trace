# Coffee Traceability System - Setup & Run Instructions

## Quick Start

### Prerequisites
- **Node.js** (v16 or higher)
- **npm** (included with Node.js)
- **Git** (for version control)
- **PowerShell** (for Windows, available by default)

### Installation

1. **Install Dependencies**
   ```bash
   npm install
   ```

2. **Install Frontend Dependencies**
   ```bash
   cd frontend
   npm install
   cd ..
   ```

## Development Mode

### Option 1: Automated Start (Recommended for Windows)

Run the start script to automatically start both Hardhat node and frontend:

```bash
npm run start-all
```

**What this does:**
- Stops any existing Hardhat/Vite processes to prevent port conflicts
- Starts a new Hardhat node (RPC on port 8545)
- Waits for the node to be ready
- Deploys contracts to the local network
- Funds test accounts
- Starts the Vite dev server for the frontend (port 5173)
- Opens two new command windows showing logs

**Expected output:**
- Hardhat node window shows: `✔ Started HTTP and WebSocket JSON-RPC server at http://127.0.0.1:8545/`
- Frontend window shows: `VITE v... ready in ... ms`
- Main console shows links to access the frontend (usually http://localhost:5173)

### Option 2: Manual Setup (More Control)

#### Terminal 1: Start Hardhat Node
```bash
npx hardhat node
```

**Expected output:**
```
Started HTTP and WebSocket JSON-RPC server at http://127.0.0.1:8545/
...
Account #0: 0x1234...
Account #1: 0x5678...
...
```

#### Terminal 2: Deploy Contracts
```bash
npx hardhat run --network localhost scripts/deploy.ts
```

**Expected output:**
```
CoffeeTraceability contract deployed to: 0xabcd...
```

#### Terminal 3: Fund Accounts
```bash
npx hardhat run --network localhost scripts/fund-accounts.ts
```

**Expected output:**
```
Funding 10 accounts...
Account 0: 0x1234... ✓
Account 1: 0x5678... ✓
...
```

#### Terminal 4: Start Frontend Dev Server
```bash
cd frontend
npm run dev
```

**Expected output:**
```
  VITE v5.0.0  ready in 123 ms

  ➜  Local:   http://localhost:5173/
  ➜  press h to show help
```

Open http://localhost:5173 in your browser.

## Testing

### Run All Tests
```bash
npx hardhat test
```

### Run Specific Test Suite
```bash
npx hardhat test test/CoffeeTraceability.t.sol
```

### Run with Coverage
```bash
npx hardhat coverage
```

## Deployment

### Deploy to Sepolia Testnet

1. **Set Up Environment Variables**
   ```bash
   # Create .env file in project root
   echo "SEPOLIA_PRIVATE_KEY=0x..." > .env
   echo "SEPOLIA_RPC_URL=https://sepolia.infura.io/v3/YOUR_INFURA_KEY" >> .env
   ```

2. **Deploy Contract**
   ```bash
   npx hardhat ignition deploy ignition/modules/CoffeeTraceability.ts --network sepolia
   ```

3. **Update Frontend Contract Address**
   - Get the deployed contract address from the output
   - Update `frontend/src/contract.ts`:
     ```typescript
     export const CONTRACT_ADDRESS = "0x..."; // New Sepolia address
     ```

4. **Update Frontend RPC URL**
   - Update `frontend/src/contract.ts` to point to Sepolia RPC

## Project Structure

```
coffee-traceability/
├── contracts/
│   ├── CoffeeTraceability.sol      # Main smart contract
│   ├── Counter.sol                 # Example contract
│   └── Counter.t.sol               # Example test
├── frontend/
│   ├── src/
│   │   ├── pages/                  # React pages
│   │   │   ├── Farmer.tsx          # Create lots
│   │   │   ├── Brewer.tsx          # Brew and rate
│   │   │   └── Rating.tsx          # Quality rating UI
│   │   ├── components/             # Reusable components
│   │   ├── contract.ts             # Contract ABIs and addresses
│   │   └── App.tsx                 # Main app
│   ├── public/                     # Static assets
│   ├── index.html                  # Entry point
│   ├── package.json                # Frontend dependencies
│   └── vite.config.ts              # Vite configuration
├── scripts/
│   ├── deploy.ts                   # Deploy contracts
│   ├── fund-accounts.ts            # Fund test accounts
│   ├── start-dev.ps1               # Automated startup script
│   ├── accounts.ts                 # List accounts
│   └── send-op-tx.ts               # Send test transactions
├── test/
│   └── CoffeeTraceability.t.sol    # Smart contract tests
├── hardhat.config.ts               # Hardhat configuration
├── tsconfig.json                   # TypeScript configuration
├── package.json                    # Backend dependencies
├── .gitignore                      # Git ignore rules
├── .env.example                    # Environment template
├── README.md                       # Project overview
├── run.md                          # This file
└── QUALITY-RETURNS-SYSTEM.md       # System design docs
```

## Troubleshooting

### Port Already in Use

**Issue:** `Error: listen EADDRINUSE: address already in use :::8545`

**Solution:**
```bash
# On Windows PowerShell (Admin)
netstat -ano | findstr :8545
taskkill /PID <PID> /F

# Or use the automated script which handles this
npm run start-all
```

### Contract Not Found After Deployment

**Issue:** Frontend shows "Contract not found" or wrong address

**Solution:**
1. Check contract address in `frontend/src/contract.ts`
2. Verify contract was deployed to localhost:
   ```bash
   npx hardhat run --network localhost scripts/deploy.ts
   ```
3. Restart frontend after updating address

### Frontend Won't Connect to Hardhat

**Issue:** MetaMask network connection fails or RPC errors

**Solution:**
1. Ensure Hardhat node is running: `npx hardhat node`
2. Add/verify localhost network in MetaMask:
   - Network name: `Hardhat`
   - RPC URL: `http://127.0.0.1:8545`
   - Chain ID: `31337`
   - Currency: `ETH`
3. Clear browser cache and reload

### npm install Fails

**Issue:** `npm ERR! code ERESOLVE` or dependency conflicts

**Solution:**
```bash
# Clear cache and reinstall
npm cache clean --force
rm package-lock.json
npm install

# For frontend
cd frontend
npm cache clean --force
rm package-lock.json
npm install
```

## Environment Variables

### .env File Template
```bash
# Sepolia deployment
SEPOLIA_PRIVATE_KEY=0x...               # Your private key (32-byte hex)
SEPOLIA_RPC_URL=https://...             # Infura, Alchemy, or similar
```

**⚠️ WARNING:** Never commit `.env` to git. It's in `.gitignore` by default.

### Getting Sepolia Testnet ETH
1. Visit https://sepoliafaucet.com
2. Enter your wallet address
3. Wait for confirmation (ETH arrives in ~1 minute)

## Development Workflow

### 1. Make Contract Changes
```bash
# Edit contracts/CoffeeTraceability.sol
# Test locally
npx hardhat test
```

### 2. Deploy Updated Contract
```bash
# Stop current Hardhat node (Ctrl+C in Terminal 1)
# Start fresh Hardhat node
npx hardhat node

# Deploy
npx hardhat run --network localhost scripts/deploy.ts

# Get new contract address, update frontend/src/contract.ts
```

### 3. Update Frontend
```bash
# Edit frontend/src/pages/*.tsx
# Changes hot-reload automatically
```

### 4. Verify Changes
```bash
# Test in browser at http://localhost:5173
# Check browser console for errors (F12)
# Check Hardhat console for transaction logs
```

## Common Tasks

### Add a New Test Account
1. Edit `hardhat.config.ts` - Add new private key to `accounts` array
2. Restart `npx hardhat node`
3. New account appears in node startup logs

### Export Contract ABI
```bash
# After deployment, find in:
artifacts/contracts/CoffeeTraceability.sol/CoffeeTraceability.json

# Copy the "abi" field to frontend/src/contract.ts
```

### View Transaction Logs
- **Hardhat Console:** Transactions appear in real-time as you interact with frontend
- **Browser Console:** Front-end errors and logs (F12 in browser)
- **Block Explorer:** For testnet deployments, use https://sepolia.etherscan.io

## Performance Tips

- **Frontend Build Time:** Use Vite (already configured) for fast hot-reload
- **Test Execution:** Run `npx hardhat test` takes ~5-10 seconds
- **Contract Compilation:** First compile takes ~30 seconds, subsequent are cached

## Getting Help

1. **Hardhat Documentation:** https://hardhat.org/docs
2. **Ethers.js Documentation:** https://docs.ethers.org/
3. **Solidity Documentation:** https://docs.soliditylang.org/
4. **Project Docs:** See `QUALITY-RETURNS-SYSTEM.md` for business logic details

## Next Steps

1. ✅ Install dependencies: `npm install && cd frontend && npm install`
2. ✅ Start development: `npm run start-all`
3. ✅ Open http://localhost:5173 in browser
4. ✅ Connect MetaMask to Hardhat network
5. ✅ Try creating a lot, brewing, and rating
6. ✅ Check console for transaction logs

Enjoy building on the Coffee Traceability system! ☕⛓️
