import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { getContract, getWallet } from '../utils';
import { Link } from 'react-router-dom';

export default function RoasterView(){
  const [lotId,setLotId]=useState("");
  const [child,setChild]=useState("");
  const [qty,setQty]=useState("");
  const [cid,setCid]=useState("");
  const [qr,setQr]=useState("");
  const [availableGrams,setAvailableGrams]=useState<number|null>(null);
  const [loading, setLoading] = useState(false);
  const [loadedLotInfo, setLoadedLotInfo] = useState<any>(null);

  async function loadLot(){
    try{
      setLoading(true);
      const c = await getContract(); if(!c) return;
      const w = await getWallet();
      if(!w) { alert('Connect wallet first'); return; }
      
      const lot = await c.getLot(lotId);
      const ownerAddr = lot[2].toLowerCase();
      const currentAddr = w.address.toLowerCase();
      
      if(ownerAddr !== currentAddr){
        alert(`❌ You do not own this lot.\n\nOwner: ${lot[2]}\nYour address: ${w.address}`);
        setAvailableGrams(null);
        setLoadedLotInfo(null);
        return;
      }
      
      setAvailableGrams(Number(lot[1]));
      setLoadedLotInfo({
        id: lotId,
        qty: Number(lot[1]),
        owner: lot[2],
        cid: lot[3]
      });
      alert(`✅ Lot loaded! Available: ${(Number(lot[1])/1000).toFixed(3)} kg`);
    }catch(err:any){ 
      console.error(err); 
      alert("Failed to load lot: " + (err?.message || String(err))); 
      setAvailableGrams(null);
      setLoadedLotInfo(null);
    } finally {
      setLoading(false);
    }
  }

  async function roast(){
    try{
      setLoading(true);
      const w = await getWallet();
      const c = await getContract();
      if(!c || !w) return;
      if(availableGrams === null){ alert("Load a lot first"); return; }
      if(!lotId.trim()){ alert("Enter the lot ID you own"); return; }
      if(!child.trim()){ alert("Enter a roasted lot ID"); return; }
      const qtyKg = parseFloat(qty);
      if(!Number.isFinite(qtyKg) || qtyKg <= 0){ alert("Enter a positive numeric quantity (kg)"); return; }
      const grams = BigInt(Math.round(qtyKg * 1000));
      if(Number(grams) > availableGrams!){ alert("Quantity too high"); return; }
      await c.transferLot(lotId, child, grams, w.address, cid);
      setQr(child);
      setLotId("");
      setChild("");
      setQty("");
      setCid("");
      setAvailableGrams(null);
      setLoadedLotInfo(null);
      alert("✅ Roast created successfully!");
    }catch(err:any){ 
      console.error(err); 
      alert("Failed to roast: " + (err?.message || String(err))); 
    } finally {
      setLoading(false);
    }
  }

  const canRoast = availableGrams !== null && lotId.trim() && child.trim() && qty.trim();

  return (
    <div className="app-container">
      <div className="app-header">
        <div className="app-content" style={{padding: '1.5rem 1rem'}}>
          <h1 style={{margin: 0, fontSize: '1.75rem'}}>🔥 Roaster</h1>
          <p style={{margin: '0.5rem 0 0 0', color: 'var(--text-light)'}}>Roast and transform coffee lots you own</p>
        </div>
      </div>

      <div className="app-content">
        <div style={{maxWidth: '600px', margin: '0 auto'}}>
          {/* Load Your Lot */}
          <div className="card" style={{marginBottom: '2rem'}}>
            <h2 style={{marginTop: 0}}>🔍 Load Your Lot</h2>
            <p style={{color: 'var(--text-light)', marginBottom: '1.5rem'}}>
              Enter a lot ID that you own (you received it through a transfer or created it)
            </p>

            <div className="form-group">
              <label htmlFor="lot-id">Your Lot ID</label>
              <div style={{display: 'grid', gridTemplateColumns: '1fr auto', gap: '0.5rem'}}>
                <input 
                  id="lot-id"
                  placeholder="e.g., FARM-2024-001 or BATCH-001" 
                  value={lotId} 
                  onChange={e=>setLotId(e.target.value)}
                />
                <button onClick={loadLot} className="btn-primary" disabled={loading} style={{width: 'auto'}}>
                  {loading ? '⏳' : '🔗'} Load
                </button>
              </div>
            </div>

            {loadedLotInfo && (
              <div style={{padding: '1rem', background: 'var(--success)', color: 'white', borderRadius: '8px', marginTop: '1rem'}}>
                <p style={{margin: '0 0 0.5rem 0', fontSize: '0.9rem', fontWeight: 500}}>✅ Lot Loaded</p>
                <p style={{margin: '0.25rem 0', fontSize: '0.9rem'}}>Available: <strong>{(loadedLotInfo.qty/1000).toFixed(3)} kg</strong></p>
                <p style={{margin: '0.25rem 0', fontSize: '0.8rem', opacity: 0.9}}>ID: {loadedLotInfo.id}</p>
              </div>
            )}
          </div>

          {/* Roasting Form */}
          {loadedLotInfo && (
            <div className="card" style={{marginBottom: '2rem'}}>
              <h2 style={{marginTop: 0}}>🔥 Roast & Create New Lot</h2>
              <p style={{color: 'var(--text-light)', marginBottom: '1.5rem'}}>Transform this coffee and create a new roasted batch</p>

              <div className="form-group">
                <label htmlFor="roasted-id">New Roasted Lot ID</label>
                <input 
                  id="roasted-id"
                  placeholder="e.g., ROAST-2024-001" 
                  value={child} 
                  onChange={e=>setChild(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label htmlFor="roast-qty">Roasted Quantity (kg)</label>
                <input 
                  id="roast-qty"
                  placeholder="How much to roast" 
                  value={qty} 
                  onChange={e=>setQty(e.target.value)}
                />
                <p style={{margin: '0.5rem 0 0 0', fontSize: '0.85rem', color: 'var(--text-light)'}}>
                  Max: {loadedLotInfo ? (loadedLotInfo.qty/1000).toFixed(3) : '0'} kg
                </p>
              </div>

              <div className="form-group">
                <label htmlFor="roast-cid">Roast Metadata CID (optional)</label>
                <input 
                  id="roast-cid"
                  placeholder="IPFS CID for roast parameters" 
                  value={cid} 
                  onChange={e=>setCid(e.target.value)}
                />
              </div>

              <button 
                onClick={roast} 
                className="btn-primary btn-block"
                disabled={!canRoast || loading}
              >
                {loading ? '⏳ Creating...' : '✅ Create Roast'}
              </button>
            </div>
          )}

          {/* Generated QR Code */}
          {qr && (
            <div className="card" style={{textAlign: 'center', marginBottom: '2rem'}}>
              <h2 style={{marginTop: 0}}>✨ Roast Created!</h2>
              <p style={{color: 'var(--text-light)'}}>Your roasted lot ID: <code>{qr}</code></p>
              
              <div style={{background: 'white', padding: '1.5rem', borderRadius: '8px', display: 'inline-block', margin: '1rem 0'}}>
                <QRCodeSVG value={window.location.origin + "/verify/" + qr} size={200} />
              </div>

              <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginTop: '1.5rem'}}>
                <Link to={"/verify/"+qr} className="btn-primary">
                  🔍 View Details
                </Link>
                <Link to="/sell" className="btn-secondary">
                  🛒 Sell Roasted
                </Link>
              </div>
            </div>
          )}

          {/* Info Box */}
          <div className="card" style={{background: 'var(--bg-tertiary)'}}>
            <h3 style={{marginTop: 0}}>💡 Workflow</h3>
            <ol style={{margin: '1rem 0', paddingLeft: '1.5rem', lineHeight: '1.8', fontSize: '0.9rem'}}>
              <li>You receive a lot through transfer from a farmer/seller</li>
              <li>Enter the lot ID that YOU now own</li>
              <li>Click "Load" to verify ownership</li>
              <li>Create a new roasted lot ID</li>
              <li>Specify roasted quantity and create</li>
              <li>Share QR code or sell the roasted batch</li>
            </ol>
          </div>

          <div style={{marginTop: '2rem', textAlign: 'center'}}>
            <Link to="/dashboard" className="btn-secondary">← Back to Dashboard</Link>
          </div>
        </div>
      </div>

      <div className="app-footer">
        <p>🔥 Roaster View | Coffee Traceability</p>
      </div>
    </div>
  );
}
