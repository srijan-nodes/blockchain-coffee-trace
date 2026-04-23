import React, { useState, useEffect } from 'react';
import { getContract, getWallet } from '../utils';
import { Link } from 'react-router-dom';

export default function RatingView(){
  const [lot, setLot] = useState("");
  const [rating, setRating] = useState("");
  const [lotInfo, setLotInfo] = useState<any>(null);
  const [returnRequests, setReturnRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasRated, setHasRated] = useState(false);

  async function loadLot(){
    try{
      if(!lot || !lot.trim()){ alert('Enter lot ID'); return; }
      setLoading(true);
      const w = await getWallet(); if(!w){ alert('Connect wallet first'); return; }
      const c = await getContract(); if(!c){ alert('No contract deployed'); return; }
      
      const lotData = await c.getLot(lot);
      const returnReqs = await c.getReturnRequests(lot);
      const userRating = await c.getRating(lot, w.address);
      
      setLotInfo({
        id: lotData[0],
        quantity: Number(lotData[1]) / 1000,
        owner: lotData[2],
        metadata: lotData[3],
        batchId: lotData[4],
        createdAt: Number(lotData[5]),
        returnEligible: lotData[6],
        returnApproved: lotData[7]
      });
      
      setReturnRequests(returnReqs);
      setHasRated(userRating > 0);
      
      alert(`✅ Lot loaded: ${lotData[0]}`);
    }catch(err:any){ 
      console.error(err); 
      alert("Failed to load lot: " + (err?.message || String(err))); 
      setLotInfo(null);
      setReturnRequests([]);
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
      
      alert(`✅ Rating submitted: ${ratingScore}/10`);
      setRating("");
      setHasRated(true);
      
      // Reload lot info to see if it became return-eligible
      await loadLot();
    }catch(err:any){ 
      console.error(err); 
      alert("Failed to submit rating: " + (err?.message || String(err))); 
    } finally {
      setLoading(false);
    }
  }

  async function requestReturn(){
    try{
      if(!lotInfo){ alert('Load a lot first'); return; }
      if(!lotInfo.returnEligible){ alert('This lot is not eligible for return'); return; }
      if(!hasRated){ alert('You must rate this lot to request a return'); return; }
      
      setLoading(true);
      const c = await getContract(); if(!c) return;
      
      const tx = await c.requestReturn(lot);
      await tx.wait();
      
      alert(`✅ Return requested for ${lot}`);
      await loadLot();
    }catch(err:any){ 
      console.error(err); 
      alert("Failed to request return: " + (err?.message || String(err))); 
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="app-container">
      <div className="app-header">
        <div className="app-content" style={{padding: '1.5rem 1rem'}}>
          <h1 style={{margin: 0, fontSize: '1.75rem'}}>⭐ Quality Rating & Returns</h1>
          <p style={{margin: '0.5rem 0 0 0', color: 'var(--text-light)'}}>Rate brews and request returns for poor quality lots</p>
        </div>
      </div>

      <div className="app-content">
        <div style={{maxWidth: '700px', margin: '0 auto'}}>
          <Link to="/dashboard" className="btn-secondary" style={{marginBottom: '1.5rem', display: 'inline-block'}}>← Back to Dashboard</Link>

          {/* Load Lot */}
          <div className="card" style={{marginBottom: '2rem'}}>
            <h2 style={{marginTop: 0}}>🔍 Load Lot</h2>
            <p style={{color: 'var(--text-light)', marginBottom: '1.5rem'}}>Enter a lot ID to rate or request return</p>

            <div className="form-group">
              <label htmlFor="lot-id">Lot ID</label>
              <div style={{display: 'grid', gridTemplateColumns: '1fr auto', gap: '0.5rem'}}>
                <input 
                  id="lot-id"
                  placeholder="e.g., ROAST-2024-001" 
                  value={lot} 
                  onChange={e=>setLot(e.target.value)}
                />
                <button onClick={loadLot} className="btn-primary" disabled={loading} style={{width: 'auto'}}>
                  {loading ? '⏳' : '🔗'} Load
                </button>
              </div>
            </div>
          </div>

          {/* Lot Info */}
          {lotInfo && (
            <div className="card" style={{marginBottom: '2rem', background: 'var(--accent-bg)', border: '1px solid var(--accent-border)'}}>
              <h3 style={{marginTop: 0}}>📋 Lot Information</h3>
              <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', fontSize: '0.95rem'}}>
                <div>
                  <p style={{color: 'var(--text-light)', marginBottom: '0.25rem'}}>Lot ID</p>
                  <code style={{fontSize: '0.9rem'}}>{lotInfo.id}</code>
                </div>
                <div>
                  <p style={{color: 'var(--text-light)', marginBottom: '0.25rem'}}>Quantity</p>
                  <p style={{margin: 0}}>{lotInfo.quantity} kg</p>
                </div>
                <div>
                  <p style={{color: 'var(--text-light)', marginBottom: '0.25rem'}}>Batch ID</p>
                  <code style={{fontSize: '0.9rem'}}>{lotInfo.batchId}</code>
                </div>
                <div>
                  <p style={{color: 'var(--text-light)', marginBottom: '0.25rem'}}>Return Eligible</p>
                  <p style={{margin: 0, fontWeight: 600, color: lotInfo.returnEligible ? 'var(--error)' : 'var(--success)'}}>
                    {lotInfo.returnEligible ? '🔴 Yes' : '🟢 No'}
                  </p>
                </div>
              </div>
              {lotInfo.returnApproved && (
                <div style={{marginTop: '1rem', padding: '0.75rem', background: 'var(--success)', color: 'white', borderRadius: '6px'}}>
                  ✅ Roaster has approved the return - you can return this lot
                </div>
              )}
            </div>
          )}

          {/* Rating Submission */}
          {lotInfo && !hasRated && (
            <div className="card" style={{marginBottom: '2rem'}}>
              <h2 style={{marginTop: 0}}>⭐ Submit Your Rating</h2>
              <p style={{color: 'var(--text-light)', marginBottom: '1.5rem'}}>Rate this lot 0-10 points</p>

              <div className="form-group">
                <label htmlFor="rating">Rating (0-10)</label>
                <div style={{display: 'flex', gap: '0.5rem', alignItems: 'flex-end'}}>
                  <div style={{flex: 1}}>
                    <input 
                      id="rating"
                      type="number"
                      min="0"
                      max="10"
                      placeholder="0-10" 
                      value={rating} 
                      onChange={e=>setRating(e.target.value)}
                    />
                  </div>
                  <span style={{fontSize: '2rem', fontWeight: 'bold'}}>
                    {rating ? (Number(rating) < 3 ? '😞' : Number(rating) < 7 ? '😐' : '😊') : ''}
                  </span>
                </div>
              </div>

              <button 
                onClick={submitRating} 
                className="btn-primary btn-block"
                disabled={!rating || loading}
              >
                {loading ? '⏳ Submitting...' : '✅ Submit Rating'}
              </button>

              <p style={{margin: '1rem 0 0 0', fontSize: '0.85rem', color: 'var(--text-light)'}}>
                💡 If 5+ brewers rate this lot below 3/10, it becomes returnable
              </p>
            </div>
          )}

          {/* Return Request */}
          {lotInfo && hasRated && lotInfo.returnEligible && (
            <div className="card" style={{marginBottom: '2rem'}}>
              <h2 style={{marginTop: 0}}>🔄 Request Return</h2>
              <p style={{color: 'var(--text-light)', marginBottom: '1.5rem'}}>
                This lot is return-eligible. You can request a return.
              </p>

              <button 
                onClick={requestReturn} 
                className="btn-primary btn-block"
                disabled={loading}
              >
                {loading ? '⏳ Requesting...' : '🔄 Request Return'}
              </button>
            </div>
          )}

          {/* Return Requests List */}
          {lotInfo && returnRequests.length > 0 && (
            <div className="card" style={{marginBottom: '2rem'}}>
              <h2 style={{marginTop: 0}}>📊 Return Requests ({returnRequests.length})</h2>
              <div style={{display: 'grid', gap: '1rem'}}>
                {returnRequests.map((req, i) => (
                  <div key={i} style={{padding: '1rem', background: 'var(--bg-secondary)', borderRadius: '6px', border: '1px solid var(--accent-border)'}}>
                    <p style={{margin: '0 0 0.5rem 0', fontSize: '0.85rem', color: 'var(--text-light)'}}>Requester</p>
                    <code style={{fontSize: '0.8rem', wordBreak: 'break-all'}}>{req.requester}</code>
                    <p style={{margin: '0.5rem 0 0 0', fontSize: '0.85rem', color: 'var(--text-light)'}}>
                      Status: {req.approved ? '✅ Approved' : '⏳ Pending'}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Info */}
          <div className="card" style={{background: 'var(--bg-tertiary)'}}>
            <h3 style={{marginTop: 0}}>ℹ️ How It Works</h3>
            <ol style={{margin: '1rem 0', paddingLeft: '1.5rem', lineHeight: '1.8', fontSize: '0.95rem'}}>
              <li><strong>Load a Lot:</strong> Enter the lot ID you want to rate</li>
              <li><strong>Submit Rating:</strong> Rate it 0-10 points</li>
              <li><strong>Become Return-Eligible:</strong> If 5+ brewers rate it below 3/10, it becomes returnable</li>
              <li><strong>Request Return:</strong> Click to request a return (available if eligible)</li>
              <li><strong>Roaster Approval:</strong> Roaster reviews and approves/denies the return</li>
              <li><strong>Batch Returns:</strong> If 5+ lots from same roast batch are returned, entire batch can be returned to farmer</li>
            </ol>
          </div>
        </div>
      </div>

      <div className="app-footer">
        <p>⭐ Quality Control | Coffee Traceability</p>
      </div>
    </div>
  );
}
