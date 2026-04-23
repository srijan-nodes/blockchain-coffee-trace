import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { getContract, getWallet } from '../utils';
import { Link } from 'react-router-dom';

export default function FarmerView(){
  const [id,setId]=useState("");
  const [qty,setQty]=useState("");
  const [cid,setCid]=useState("");
  const [batchId, setBatchId] = useState("");
  const [qr,setQr]=useState("");
  const [loading, setLoading] = useState(false);

  async function create(){
    try{
      if(!id || !id.trim()){ alert('Enter lot ID'); return; }
      if(!batchId || !batchId.trim()){ alert('Enter roast batch ID'); return; }
      const w = await getWallet();
      if(!w){ alert('Connect wallet first'); return; }
      const c = await getContract();
      if(!c){ alert('No contract deployed'); return; }
      const qtyNum = parseFloat(qty);
      if(!Number.isFinite(qtyNum) || qtyNum <= 0){ alert("Enter a positive numeric quantity (kg)"); return; }
      
      setLoading(true);
      const grams = BigInt(Math.round(qtyNum * 1000));
      const tx = await c.createLot(id, grams, cid, batchId);
      await tx.wait();
      setQr(id);
      setId("");
      setQty("");
      setCid("");
      setBatchId("");
      alert('Lot created successfully: ' + id);
    }catch(err:any){ 
      console.error(err); 
      alert("Failed to create lot: " + (err?.message || String(err))); 
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="app-container">
      <div className="app-header">
        <div className="app-content" style={{padding: '1.5rem 1rem'}}>
          <h1 style={{margin: 0, fontSize: '1.75rem'}}>🌾 Farmer</h1>
          <p style={{margin: '0.5rem 0 0 0', color: 'var(--text-light)'}}>Create and track your coffee harvests</p>
        </div>
      </div>

      <div className="app-content">
        <div style={{maxWidth: '600px', margin: '0 auto'}}>
          {/* Create Harvest Form */}
          <div className="card" style={{marginBottom: '2rem'}}>
            <h2 style={{marginTop: 0}}>📝 Create New Harvest</h2>
            <p style={{color: 'var(--text-light)', marginBottom: '1.5rem'}}>Register a new coffee lot from your farm</p>

            <div className="form-group">
              <label htmlFor="lot-id">Lot ID</label>
              <input 
                id="lot-id"
                placeholder="e.g., FARM-2024-001" 
                value={id} 
                onChange={e=>setId(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label htmlFor="quantity">Quantity (kg)</label>
              <input 
                id="quantity"
                placeholder="e.g., 50.5" 
                value={qty} 
                onChange={e=>setQty(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label htmlFor="metadata-cid">Farm Metadata CID (optional)</label>
              <input 
                id="metadata-cid"
                placeholder="IPFS CID for farm details" 
                value={cid} 
                onChange={e=>setCid(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label htmlFor="batch-id">Roast Batch ID</label>
              <input 
                id="batch-id"
                placeholder="e.g., ROAST-2024-BATCH-A" 
                value={batchId} 
                onChange={e=>setBatchId(e.target.value)}
              />
              <p style={{margin: '0.5rem 0 0 0', fontSize: '0.85rem', color: 'var(--text-light)'}}>
                Unique identifier for tracking which roasting batch this harvest will be in (for quality tracking)
              </p>
            </div>

            <button 
              onClick={create} 
              className="btn-primary btn-block"
              disabled={loading}
            >
              {loading ? '⏳ Creating...' : '✅ Create Harvest'}
            </button>
          </div>

          {/* Generated QR Code */}
          {qr && (
            <div className="card" style={{textAlign: 'center'}}>
              <h2 style={{marginTop: 0}}>✨ Harvest Created!</h2>
              <p style={{color: 'var(--text-light)'}}>Your lot ID: <code>{qr}</code></p>
              
              <div style={{background: 'white', padding: '1.5rem', borderRadius: '8px', display: 'inline-block', margin: '1rem 0'}}>
                <QRCodeSVG value={window.location.origin + "/verify/" + qr} size={200} />
              </div>

              <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginTop: '1.5rem'}}>
                <Link to={"/verify/"+qr} className="btn-primary">
                  🔍 View Details
                </Link>
                <Link to="/sell" className="btn-secondary">
                  🛒 Sell Lot
                </Link>
              </div>
            </div>
          )}

          {/* Info Box */}
          <div className="card" style={{background: 'var(--bg-tertiary)'}}>
            <h3 style={{marginTop: 0}}>💡 Tips</h3>
            <ul style={{margin: '1rem 0', paddingLeft: '1.5rem', lineHeight: '1.8'}}>
              <li>Use a unique Lot ID for each harvest</li>
              <li>Specify the quantity in kilograms</li>
              <li>Optionally attach IPFS metadata (farm location, date, altitude, etc.)</li>
              <li>Share the QR code to track your harvest through the supply chain</li>
            </ul>
          </div>

          <div style={{marginTop: '2rem', textAlign: 'center'}}>
            <Link to="/dashboard" className="btn-secondary">← Back to Dashboard</Link>
          </div>
        </div>
      </div>

      <div className="app-footer">
        <p>🌾 Farmer View | Coffee Traceability</p>
      </div>
    </div>
  );
}
