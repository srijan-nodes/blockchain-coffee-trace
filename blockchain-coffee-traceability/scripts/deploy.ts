import hre from 'hardhat';
import fs from 'fs';
import path from 'path';

async function main(){
  const { ethers } = await hre.network.connect();

  const signers = await ethers.getSigners();
  const deployer = signers[0];
  console.log('Deploying contracts with deployer:', await deployer.getAddress());

  const factory = await ethers.getContractFactory("CoffeeTraceability", deployer);
  const contract = await factory.deploy();
  await contract.waitForDeployment();

  const addr = await contract.getAddress();
  console.log("Contract deployed to:", addr);

  // If frontend contract file exists, update the CONTRACT_ADDRESS constant so frontend points to the right address
  try{
    const frontPath = path.resolve(process.cwd(), 'frontend', 'src', 'contract.ts');
    if(fs.existsSync(frontPath)){
      let content = fs.readFileSync(frontPath, 'utf8');
      // Replace the export const CONTRACT_ADDRESS block
      if(/export const CONTRACT_ADDRESS/.test(content)){
        content = content.replace(/export const CONTRACT_ADDRESS[\s\S]*?;\s*/m, `export const CONTRACT_ADDRESS =\n"${addr}";\n`);
      } else {
        content = `export const CONTRACT_ADDRESS =\n"${addr}";\n\n` + content;
      }
      fs.writeFileSync(frontPath, content, 'utf8');
      console.log('Updated frontend contract file at', frontPath);
    } else {
      console.warn('Frontend contract file not found at', frontPath);
    }
  }catch(e){ console.warn('Failed to update frontend contract file', e); }

  // Also write initial account order for the frontend. Prefer scripts/fund-list.json if present; otherwise use provider accounts.
  try{
    const fundListPath = path.resolve(process.cwd(), 'scripts', 'fund-list.json');
    let initialList: string[] | null = null;
    if(fs.existsSync(fundListPath)){
      try{ initialList = JSON.parse(fs.readFileSync(fundListPath, 'utf8')).filter(Boolean); }catch(e){ initialList = null; }
    }

    if(!initialList){
      // fallback to provider signer addresses
      const signers = await ethers.getSigners();

      initialList = signers.map(s => s.address.toLowerCase());
    }

    const initialFile = path.resolve(process.cwd(), 'frontend', 'src', 'initialAccounts.ts');
    const exportContent = `export const INITIAL_ACCOUNT_ORDER = ${JSON.stringify(initialList, null, 2)};\n`;
    fs.writeFileSync(initialFile, exportContent, 'utf8');
    console.log('Wrote frontend initial account order to', initialFile);
  }catch(e){ console.warn('Failed to write initialAccounts for frontend', e); }
}

main().catch((err)=>{ console.error(err); process.exit(1); });

