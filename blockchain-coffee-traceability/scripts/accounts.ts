import hre from "hardhat";

async function main(){

const accounts =
await ethers.getSigners();

for(const a of accounts){

console.log(a.address);

}

}

main();

// Owner: 0x0783FF97A80fB3d418DeDbD7cB6530D3AD65D66C
// Your address: 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266