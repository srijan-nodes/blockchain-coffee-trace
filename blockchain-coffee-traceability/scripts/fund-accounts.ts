import fs from "fs";
import path from "path";

export default async function main(hre: any){
  const p = path.resolve(process.cwd(), 'scripts', 'fund-list.json');
  if(!fs.existsSync(p)){
    console.error('No fund-list.json found at', p);
    process.exit(1);
  }

  const raw = fs.readFileSync(p, 'utf8');
  const list: string[] = JSON.parse(raw).filter(Boolean);
  if(list.length === 0){ console.log('No addresses to fund'); return; }

  const ethers = (hre as any).ethers;
  if(!ethers){
    throw new Error('ethers not available on hre');
  }

  const signers = await ethers.getSigners();
  const funder = signers[0];
  console.log('Using funder:', await funder.getAddress());

  const providerAccounts = (await ethers.provider.listAccounts()).map((a:any) => a.toLowerCase());

  for(const addr of list){
    const normalized = addr.toLowerCase();
    const isProviderAccount = providerAccounts.includes(normalized);
    if(isProviderAccount){
      console.log('Target address is a Hardhat provider signer:', addr);
    } else {
      console.log('Target address is NOT a provider signer (external). Make sure its private key is imported into MetaMask to use it):', addr);
    }

    console.log('Funding', addr, 'with 10 ETH');
    const tx = await funder.sendTransaction({ to: addr, value: ethers.parseEther('10') });
    await tx.wait();
    console.log('Funded', addr);
    const bal = await ethers.provider.getBalance(addr);
    console.log('Balance after funding:', addr, ethers.formatEther(bal));
  }

  console.log('\nFinal balances:');
  for(const addr of list){
    const bal = await ethers.provider.getBalance(addr);
    console.log(addr, ethers.formatEther(bal));
  }
}
