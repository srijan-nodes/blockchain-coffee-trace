import { ethers } from 'ethers';
import { CONTRACT_ADDRESS, ABI } from './contract';

// wallet helpers
export async function getWallet(){
  const eth = (window as any).ethereum;
  if(!eth){ alert('install metamask'); return null; }
  const provider = new ethers.BrowserProvider(eth);
  await provider.send('eth_requestAccounts', []);
  const signer = await provider.getSigner();
  const address = await signer.getAddress();
  return { provider, signer, address };
}

export async function getContract(){
  const w = await getWallet();
  if(!w) return null;
  try{
    const code = await w.provider.getCode(CONTRACT_ADDRESS);
    console.log('Contract code at', CONTRACT_ADDRESS, code);
    if(!code || code === '0x'){
      alert('No contract deployed at ' + CONTRACT_ADDRESS + '. Deploy contracts or update CONTRACT_ADDRESS.');
      return null;
    }
  }catch(e){ console.error('Failed to fetch code for contract', e); }
  const contract = new ethers.Contract(CONTRACT_ADDRESS, ABI, w.signer);
  return contract;
}

// profiles stored in localStorage under 'profiles'
export function loadProfiles(){
  try{
    const raw = JSON.parse(localStorage.getItem('profiles') || '{}');
    const cleaned: Record<string, any> = {};
    for(const k of Object.keys(raw)){
      const v = raw[k];
      if(v && typeof v === 'object' && typeof v.name === 'string'){
        cleaned[k.toLowerCase()] = v;
      }
    }
    if(Object.keys(raw).length !== Object.keys(cleaned).length){
      localStorage.setItem('profiles', JSON.stringify(cleaned));
    }
    return cleaned;
  }catch(e){ return {}; }
}

// account index mapping (address -> stable numeric id)
export function loadAccountIndex(){
  try{ return JSON.parse(localStorage.getItem('accountIndex') || '{}'); }catch(e){ return {}; }
}
export function persistAccountIndex(map:any){
  try{ localStorage.setItem('accountIndex', JSON.stringify(map)); }catch(e){}
}
export function setInitialAccountOrder(order: string[]){
  try{ localStorage.setItem('initialAccountOrder', JSON.stringify(order.map(a=>a.toLowerCase()))); }catch(e){}
}
export function getInitialAccountOrder(): string[] | null{
  try{ const raw = localStorage.getItem('initialAccountOrder'); if(!raw) return null; const arr = JSON.parse(raw); return Array.isArray(arr) ? arr.map((a:any)=>String(a).toLowerCase()) : null; }catch(e){ return null; }
}

export function assignAccountIndex(addr:string){
  const addrLow = addr.toLowerCase();
  const map: Record<string, number> = loadAccountIndex();
  if(map[addrLow]) return map[addrLow];

  // If no mapping exists yet, try to build a deterministic mapping from initialAccountOrder if provided
  if(Object.keys(map).length === 0){
    try{
      const initial = getInitialAccountOrder();
      if(initial && initial.length > 0){
        let idx = 1;
        for(const a of initial){ map[a] = idx++; }
      } else {
        // fallback: build mapping from known profiles
        const profiles = loadProfiles();
        const set = new Set<string>(Object.keys(profiles).map(k=>k.toLowerCase()));
        // include currently selected wallet address (if any) for better coverage
        const eth = (window as any).ethereum;
        if(eth && eth.selectedAddress) set.add(String(eth.selectedAddress).toLowerCase());
        const arr = Array.from(set).sort();
        let idx = 1;
        for(const a of arr){ map[a] = idx++; }
      }
    }catch(e){ /* ignore and fallback */ }
  }

  // If still not present, assign next sequential id
  if(!map[addrLow]){
    let max = 0;
    for(const k of Object.keys(map)){ const v = Number(map[k]); if(!isNaN(v) && v > max) max = v; }
    map[addrLow] = max + 1;
  }

  persistAccountIndex(map);
  return map[addrLow];
}

export function getCurrentAddressFromStorage(){
  return (localStorage.getItem('currentAddress') || '').toLowerCase();
}

// Seed accountIndex from provider accounts (async). This ensures deterministic numbering for
// MetaMask-imported Hardhat accounts even before users register profiles.
export async function seedAccountIndexFromProvider(){
  try{
    // First, try to import a generated initialAccounts file (created by deploy script)
    try{
      const mod = await import('./initialAccounts');
      const initial: string[] = mod.INITIAL_ACCOUNT_ORDER || [];
      if(initial && initial.length){
        const map: Record<string, number> = {};
        initial.forEach((a,i)=> map[a.toLowerCase()] = i+1);
        persistAccountIndex(map);
        return;
      }
    }catch(e){ /* ignore if file not present */ }

    const eth = (window as any).ethereum;
    if(!eth) return;
    const provider = new ethers.BrowserProvider(eth);
    // Do not prompt; eth_accounts returns accounts the user has exposed to the site
    const accounts: string[] = await provider.send('eth_accounts', []);
    if(!accounts || accounts.length === 0) return;
    const map: Record<string, number> = loadAccountIndex();
    let max = 0;
    for(const v of Object.values(map)){ const n = Number(v); if(!isNaN(n) && n > max) max = n; }

    if(Object.keys(map).length === 0){
      // Seed from provider order to keep Hardhat account numbers stable
      accounts.forEach((a,i)=>{ map[a.toLowerCase()] = i+1; });
    } else {
      // Add any missing provider accounts after existing ones
      for(const a of accounts){ const al = a.toLowerCase(); if(!map[al]) map[al] = ++max; }
    }

    persistAccountIndex(map);
  }catch(e){ console.warn('seedAccountIndexFromProvider failed', e); }
}

// Safely stringify values that may contain BigInt (ethers v6 returns bigint for uint256)
export function stringifySafe(obj:any){
  return JSON.stringify(obj, (_k, v) => (typeof v === 'bigint' ? v.toString() : v));
}
