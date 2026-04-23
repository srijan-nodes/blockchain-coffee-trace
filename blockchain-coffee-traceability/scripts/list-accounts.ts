export default async function main(hre: any){
  const ethers = (hre as any).ethers;
  if(!ethers) throw new Error('ethers not available on hre');
  const accounts = await ethers.provider.listAccounts();
  console.log('Provider accounts:');
  for(const a of accounts) console.log(a);
}
