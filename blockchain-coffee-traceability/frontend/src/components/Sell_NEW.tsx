import React, { useEffect, useState } from 'react';
import { getContract, getWallet } from '../utils';
import { Link } from 'react-router-dom';
import { ACCOUNT_ALIASES, getAddressByAlias, INITIAL_ACCOUNT_ORDER } from '../initialAccounts';

export default function Sell(){
  const [parent,setParent] = useState('');
  const [child,setChild] = useState('');
  const [kg,setKg] = useState('');
  const [recipientUser,setRecipientUser] = useState('');
  const [lotInfo, setLotInfo] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [transferResult, setTransferResult] = useState<any>(null);
  const [currentWalletAddr, setCurrentWalletAddr] = useState('');
  const [currentWalletName, setCurrentWalletName] = useState('');

  useEffect(()=>{ 
    getWallet().then(w => {
      if(w) {
        const addr = w.address.toLowerCase();
        setCurrentWalletAddr(addr);
        setCurrentWalletName(ACCOUNT_ALIASES[addr] || addr);
      }
    });
  },[]);

  async function onLoad(){
    if(!parent || !parent.trim()){ alert('Enter parent lot id'); return; }
    try{
      setLoading(true);
      const w = await getWallet();
      if(!w){ alert('Connect wallet first'); return; }
      const c = await getContract(); if(!c){ alert('No contract deployed'); return; }
      const info = await c.getLot(parent);
      
      const ownerAddr = info[2].toLowerCase();
      const currentAddr = w.address.toLowerCase();
      if(ownerAddr !== currentAddr){
        const ownerName = ACCOUNT_ALIASES[ownerAddr] || ownerAddr.slice(0,10);
        const yourName = ACCOUNT_ALIASES[currentAddr] || currentAddr.slice(0,10);
        alert(`❌ You do not own this lot.\n\nOwner: ${ownerName}\nYour address: ${yourName}`);
        setLotInfo(null);
        return;
      }
      
      setLotInfo(info);
      alert('✅ Lot loaded! Available: ' + (Number(info[1])/1000).toFixed(3) + ' kg');
    }catch(e:any){ 
      alert('Error loading: '+ (e?.message||String(e))); 
      setLotInfo(null);
    } finally {
      setLoading(false);
    }
  }

  async function onSell(){
    try{
      if(!parent || !parent.trim()){ alert('Enter parent lot id'); return; }
      if(!child || !child.trim()){ alert('Enter child lot id'); return; }
      const kgNum = Number(kg);
      if(!Number.isFinite(kgNum) || kgNum <= 0){ alert('Enter valid positive kg'); return; }
      const grams = BigInt(Math.round(kgNum * 1000));
      
      const w = await getWallet();
      if(!w){ alert('Connect wallet first'); return; }
      
      const c = await getContract(); if(!c){ alert('No contract deployed'); return; }
      if(!recipientUser){ alert('Choose recipient'); return; }
      
      const recipientAddr = getAddressByAlias(recipientUser);
      if(!recipientAddr){ alert('Recipient not found'); return; }
      
      const lotInfo = await c.getLot(parent);
      const ownerAddr = lotInfo[2].toLowerCase();
      const currentAddr = w.address.toLowerCase();
      if(ownerAddr !== currentAddr){
        const ownerName = ACCOUNT_ALIASES[ownerAddr] || ownerAddr;
        const yourName = ACCOUNT_ALIASES[currentAddr] || currentAddr;
        alert(`❌ You do not own this lot.\n\nOwner: ${ownerName}\nYou: ${yourName}`);
        return;
      }
      
      setLoading(true);
      const tx = await c.transferLot(parent, child, grams, recipientAddr, "");
      await tx.wait();
      setTransferResult({
        parentId: parent,
        childId: child,
        quantity: (kgNum).toFixed(3),
        recipientUser: recipientUser,
        recipientAddr: recipientAddr
      });
      setParent("");
      setChild("");
      setKg("");
      setRecipientUser("");
      setLotInfo(null);
    }catch(e:any){ 
      alert('Error: '+ (e?.message||String(e))); 
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="app-container">
      <div className="app-header">
        <div className="app-content" style={{padding: '1.5rem 1rem'}}>
          <h1 style={{margin: 0, fontSize: '1.75rem'}}>🛒 Sell Coffee</h1>
          <p style={{margin: '0.5rem 0 0 0', color: 'var(--text-light)'}}>Transfer coffee to other participants</p>
        </div>
      </div>

      <div className="app-content">
        <div style={{maxWidth: '600px', margin: '0 auto'}}>
          <Link to="/dashboard" className="btn-secondary" style={{marginBottom: '1.5rem', display: 'inline-block'}}>← Back to Dashboard</Link>

          {currentWalletName && (
            <div style={{padding: '1rem', background: 'var(--accent-bg)', borderRadius: '8px', border: '1px solid var(--accent-border)', marginBottom: '2rem'}}>
              <p style={{margin: 0, fontSize: '0.9rem', color: 'var(--text-light)'}}>Your Account:</p>
              <p style={{margin: '0.25rem 0 0 0', fontSize: '1.1rem', fontWeight: 600}}>{currentWalletName}</p>
            </div>
          )}

          {transferResult && (
            <div style={{padding: '1.5rem', background: 'var(--success)', borderRadius: '8px', border: '2px solid var(--success-dark)', marginBottom: '2rem'}}>
              <h3 style={{margin: '0 0 1rem 0', color: 'white', fontSize: '1.25rem'}}>✅ Transfer Complete!</h3>
              <p style={{margin: 0, color: 'white', fontSize: '1rem'}}>
                <strong>From:</strong> {transferResult.parentId}
              </p>
              <p style={{margin: '0.5rem 0', color: 'white', fontSize: '1rem'}}>
                <strong>Amount:</strong> {transferResult.quantity} kg
              </p>
              <p style={{margin: '0.5rem 0', color: 'white', fontSize: '1rem'}}>
                <strong>To:</strong> {transferResult.recipientUser}
              </p>
              <p style={{margin: '1rem 0 0 0', fontSize: '0.9rem', opacity: 0.95}}>
                📢 Share the Child Lot ID <code style={{background: 'rgba(0,0,0,0.2)', padding: '0.25rem 0.5rem', borderRadius: '4px'}}>{transferResult.childId}</code> with the recipient!
              </p>
              <button 
                onClick={() => setTransferResult(null)} 
                style={{marginTop: '1rem', width: '100%', padding: '0.75rem', background: 'white', color: 'var(--success)', border: 'none', borderRadius: '8px', fontWeight: 600, cursor: 'pointer'}}
              >
                ➕ Transfer Another
              </button>
            </div>
          )}

          <div className="card" style={{marginBottom: '2rem'}}>
            <h2 style={{marginTop: 0}}>🔍 Select Lot to Sell</h2>
            <p style={{color: 'var(--text-light)', marginBottom: '1.5rem'}}>Load the coffee lot you want to transfer</p>

            <div className="form-group">
              <label htmlFor="parent-lot">Parent Lot ID</label>
              <div style={{display: 'grid', gridTemplateColumns: '1fr auto', gap: '0.5rem'}}>
                <input 
                  id="parent-lot"
                  placeholder="e.g., FARM-2024-001" 
                  value={parent} 
                  onChange={e=>setParent(e.target.value)}
                />
                <button onClick={onLoad} className="btn-primary" disabled={loading} style={{width: 'auto'}}>
                  {loading ? '⏳' : '🔗'} Load
                </button>
              </div>
            </div>

            {lotInfo && (
              <div style={{padding: '1rem', background: 'var(--accent-bg)', borderRadius: '8px', border: '1px solid var(--accent-border)'}}>
                <p style={{margin: '0 0 0.5rem 0', fontSize: '0.9rem', color: 'var(--text-light)'}}>Available Quantity:</p>
                <p style={{margin: 0, fontSize: '1.25rem', fontWeight: 600, color: 'var(--primary)'}}>
                  {(Number(lotInfo[1])/1000).toFixed(3)} kg
                </p>
              </div>
            )}
          </div>

          {lotInfo && (
            <div className="card">
              <h2 style={{marginTop: 0}}>🔄 Create Transfer</h2>
              <p style={{color: 'var(--text-light)', marginBottom: '1.5rem'}}>Complete the transfer details</p>

              <div className="form-group">
                <label htmlFor="transfer-id">Child Lot ID</label>
                <input 
                  id="transfer-id"
                  placeholder="e.g., BATCH-2024-001" 
                  value={child} 
                  onChange={e=>setChild(e.target.value)}
                />
                <p style={{margin: '0.5rem 0 0 0', fontSize: '0.85rem', color: 'var(--text-light)'}}>
                  Create a unique ID for this batch. Share this with the recipient!
                </p>
              </div>

              <div className="form-group">
                <label htmlFor="transfer-kg">Quantity (kg)</label>
                <input 
                  id="transfer-kg"
                  placeholder="How much to transfer" 
                  value={kg} 
                  onChange={e=>setKg(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label htmlFor="recipient">Recipient Account</label>
                <select 
                  id="recipient"
                  value={recipientUser}
                  onChange={e=>setRecipientUser(e.target.value)}
                >
                  <option value="">-- Select recipient --</option>
                  {INITIAL_ACCOUNT_ORDER.map(addr => (
                    <option key={addr} value={ACCOUNT_ALIASES[addr.toLowerCase()]}>
                      {ACCOUNT_ALIASES[addr.toLowerCase()]}
                    </option>
                  ))}
                </select>
              </div>

              <button 
                onClick={onSell} 
                className="btn-primary btn-block"
                disabled={!lotInfo || loading}
              >
                {loading ? '⏳ Processing...' : '✅ Complete Transfer'}
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="app-footer">
        <p>☕ Coffee Traceability | Transfer Ownership</p>
      </div>
    </div>
  );
}
