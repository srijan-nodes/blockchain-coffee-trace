import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { getContract, getWallet } from '../utils';
import { Link } from 'react-router-dom';

export default function BrewerView(){
  const [lot,setLot]=useState("");
  const [brewMethod,setBrewMethod]=useState("");
  const [dose,setDose]=useState("");
  const [yieldAmt,setYieldAmt]=useState("");
  const [grind,setGrind]=useState("");
  const [waterTemp,setWaterTemp]=useState("");
  const [brewTime,setBrewTime]=useState("");
  const [flavorNotes,setFlavorNotes]=useState("");
  const [rating,setRating]=useState("");
  const [qr,setQr]=useState("");
  const [owner,setOwner]=useState("");
  const [loading, setLoading] = useState(false);

  async function loadOwner(){
    try{
      setLoading(true);
      const w = await getWallet(); if(!w){ alert('Connect metamask first'); return; }
      const c = await getContract(); if(!c) return;
      const lotData = await c.getLot(lot);
      const ownerAddr = lotData[2];
      setOwner(ownerAddr);
      if(!ownerAddr){ alert('Could not load lot owner'); return; }
      if(ownerAddr.toLowerCase() !== w.address.toLowerCase()){ 
        alert('❌ You do not own this lot.\n\nOwner: ' + ownerAddr); 
        setOwner("");
      } else { 
        alert('✅ You own this lot!'); 
      }
    }catch(err:any){ 
      console.error(err); 
      alert('Failed to check ownership: ' + (err?.message || String(err))); 
      setOwner("");
    } finally {
      setLoading(false);
    }
  }

  async function brew(){
    try{
      setLoading(true);
      const c = await getContract(); if(!c) return;
      const details = { method: brewMethod, dose, yield: yieldAmt, grind, waterTemp, brewTime, flavorNotes, rating };
      const metadata = JSON.stringify(details);
      await c.logBrew(lot, metadata);
      
      // Submit rating if provided
      if (rating && Number(rating) >= 0 && Number(rating) <= 10) {
        const ratingScore = Math.round(Number(rating));
        const tx = await c.submitRating(lot, ratingScore);
        await tx.wait();
      }
      
      setQr(lot);
      setLot("");
      setBrewMethod("");
      setDose("");
      setYieldAmt("");
      setGrind("");
      setWaterTemp("");
      setBrewTime("");
      setFlavorNotes("");
      setRating("");
      setOwner("");
      alert("✅ Brew logged and rated successfully!");
    }catch(err:any){ 
      console.error(err); 
      alert("Failed to log brew: " + (err?.message || String(err))); 
    } finally {
      setLoading(false);
    }
  }

  async function submitRating(){
    try{
      if(!lot || !lot.trim()){ alert('Enter lot ID'); return; }
      if(!rating || Number(rating) < 0 || Number(rating) > 10){ alert('Rating must be 0-10'); return; }
      
      setLoading(true);
      const c = await getContract(); if(!c) return;
      const w = await getWallet(); if(!w) return;
      
      const ratingScore = Math.round(Number(rating));
      const tx = await c.submitRating(lot, ratingScore);
      await tx.wait();
      
      alert(`✅ Rating submitted: ${ratingScore}/10\n\nIf enough brewers rate this lot poorly, it may become returnable.`);
      setLot("");
      setRating("");
      setOwner("");
    }catch(err:any){ 
      console.error(err); 
      alert("Failed to submit rating: " + (err?.message || String(err))); 
    } finally {
      setLoading(false);
    }
  }

  const brewMethodOptions = ['Pour Over', 'Espresso', 'French Press', 'AeroPress', 'Moka Pot', 'Turkish', 'Siphon'];
  const grindOptions = ['Extra Coarse', 'Coarse', 'Medium-Coarse', 'Medium', 'Medium-Fine', 'Fine', 'Extra Fine'];

  return (
    <div className="app-container">
      <div className="app-header">
        <div className="app-content" style={{padding: '1.5rem 1rem'}}>
          <h1 style={{margin: 0, fontSize: '1.75rem'}}>☕ Brewer</h1>
          <p style={{margin: '0.5rem 0 0 0', color: 'var(--text-light)'}}>Log and document your brew experiences</p>
        </div>
      </div>

      <div className="app-content">
        <div style={{maxWidth: '700px', margin: '0 auto'}}>
          {/* Select Lot */}
          <div className="card" style={{marginBottom: '2rem'}}>
            <h2 style={{marginTop: 0}}>☕ Select Coffee Lot</h2>
            <p style={{color: 'var(--text-light)', marginBottom: '1.5rem'}}>Enter a lot you own to log brew details</p>

            <div className="form-group">
              <label htmlFor="lot-id">Lot ID</label>
              <div style={{display: 'grid', gridTemplateColumns: '1fr auto', gap: '0.5rem'}}>
                <input 
                  id="lot-id"
                  placeholder="e.g., ROAST-2024-001" 
                  value={lot} 
                  onChange={e=>setLot(e.target.value)}
                />
                <button onClick={loadOwner} className="btn-primary" disabled={loading} style={{width: 'auto'}}>
                  {loading ? '⏳' : '✓'} Check
                </button>
              </div>
            </div>

            {owner && (
              <div style={{padding: '1rem', background: 'var(--success)', color: 'white', borderRadius: '8px', marginTop: '1rem'}}>
                <p style={{margin: 0, fontWeight: 500}}>✅ You own this lot</p>
              </div>
            )}
          </div>

          {/* Brew Details Form */}
          {owner && (
            <div className="card" style={{marginBottom: '2rem'}}>
              <h2 style={{marginTop: 0}}>🔬 Brew Parameters</h2>

              <div className="form-group">
                <label htmlFor="brew-method">Brew Method</label>
                <select id="brew-method" value={brewMethod} onChange={e=>setBrewMethod(e.target.value)}>
                  <option value="">-- select method --</option>
                  {brewMethodOptions.map(m => <option key={m} value={m}>{m}</option>)}
                </select>
              </div>

              <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem'}}>
                <div className="form-group" style={{marginBottom: 0}}>
                  <label htmlFor="dose">Dose (g)</label>
                  <input 
                    id="dose"
                    placeholder="e.g., 18" 
                    value={dose} 
                    onChange={e=>setDose(e.target.value)}
                  />
                </div>

                <div className="form-group" style={{marginBottom: 0}}>
                  <label htmlFor="yield">Yield (g)</label>
                  <input 
                    id="yield"
                    placeholder="e.g., 36" 
                    value={yieldAmt} 
                    onChange={e=>setYieldAmt(e.target.value)}
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="grind">Grind Size</label>
                <select id="grind" value={grind} onChange={e=>setGrind(e.target.value)}>
                  <option value="">-- select grind --</option>
                  {grindOptions.map(g => <option key={g} value={g}>{g}</option>)}
                </select>
              </div>

              <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem'}}>
                <div className="form-group" style={{marginBottom: 0}}>
                  <label htmlFor="water-temp">Water Temp (°C)</label>
                  <input 
                    id="water-temp"
                    placeholder="e.g., 95" 
                    value={waterTemp} 
                    onChange={e=>setWaterTemp(e.target.value)}
                  />
                </div>

                <div className="form-group" style={{marginBottom: 0}}>
                  <label htmlFor="brew-time">Brew Time (s)</label>
                  <input 
                    id="brew-time"
                    placeholder="e.g., 30" 
                    value={brewTime} 
                    onChange={e=>setBrewTime(e.target.value)}
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="flavor-notes">Flavor Notes</label>
                <textarea 
                  id="flavor-notes"
                  placeholder="e.g., Bright acidity, fruity notes, smooth finish" 
                  value={flavorNotes} 
                  onChange={e=>setFlavorNotes(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label htmlFor="rating">Rating (1-10)</label>
                <input 
                  id="rating"
                  placeholder="e.g., 8" 
                  value={rating} 
                  onChange={e=>setRating(e.target.value)}
                />
              </div>

              <button 
                onClick={brew} 
                className="btn-primary btn-block"
                disabled={!owner || loading}
              >
                {loading ? '⏳ Logging...' : '✅ Log Brew'}
              </button>
            </div>
          )}

          {/* Generated QR Code */}
          {qr && (
            <div className="card" style={{textAlign: 'center', marginBottom: '2rem'}}>
              <h2 style={{marginTop: 0}}>✨ Brew Logged!</h2>
              <p style={{color: 'var(--text-light)'}}>Lot ID: <code>{qr}</code></p>
              
              <div style={{background: 'white', padding: '1.5rem', borderRadius: '8px', display: 'inline-block', margin: '1rem 0'}}>
                <QRCodeSVG value={window.location.origin + "/verify/" + qr} size={200} />
              </div>

              <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginTop: '1.5rem'}}>
                <Link to={"/verify/"+qr} className="btn-primary">
                  🔍 View Brew Details
                </Link>
                <button onClick={() => setQr("")} className="btn-secondary">
                  ➕ Log Another
                </button>
              </div>
            </div>
          )}

          {/* Info Box */}
          <div className="card" style={{background: 'var(--bg-tertiary)'}}>
            <h3 style={{marginTop: 0}}>💡 Tips</h3>
            <ul style={{margin: '1rem 0', paddingLeft: '1.5rem', lineHeight: '1.8'}}>
              <li>You must own the coffee lot to log brew details</li>
              <li>Fill in as many parameters as you have</li>
              <li>All brew details are stored on blockchain</li>
              <li>Share the QR code to show your brew experience</li>
            </ul>
          </div>

          <div style={{marginTop: '2rem', textAlign: 'center'}}>
            <Link to="/dashboard" className="btn-secondary">← Back to Dashboard</Link>
          </div>
        </div>
      </div>

      <div className="app-footer">
        <p>☕ Brewer View | Coffee Traceability</p>
      </div>
    </div>
  );
}
