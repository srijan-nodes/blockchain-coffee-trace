export const CONTRACT_ADDRESS =
"0x5FbDB2315678afecb367f032d93F642f64180aa3";
export const ABI = [
  "function createLot(string,uint256,string)",
  "function transferLot(string,string,uint256,address,string)",
  "function logBrew(string,string)",
  "function getLot(string) view returns(string,uint256,address,string,uint256)",
  "function getParents(string) view returns(string[])",
  "function getChildren(string) view returns(string[])",
  "function getBrews(string) view returns(tuple(address brewer,string cid,uint256 createdAt)[])",
  // events for parsing logs
  "event LotCreated(string,uint256,address)",
  "event LotTransferred(string,string,uint256,address)",
  "event BrewLogged(string,address)"
];
