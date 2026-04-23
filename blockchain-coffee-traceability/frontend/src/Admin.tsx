import React, { useState, useEffect } from "react";
import { ethers } from "ethers";
import { Link } from "react-router-dom";
import { CONTRACT_ADDRESS, ABI } from "./contract";

function Admin(){
  const [nodes,setNodes]=useState<any[]>([]);
  const [edges,setEdges]=useState<any[]>([]);
  const [tooltip,setTooltip]=useState({show:false,x:0,y:0,html:''});
  const [ownerTotals,setOwnerTotals]=useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(()=>{ loadGraph(); },[]);

  async function loadGraph(){
    try{
      setLoading(true);
      const eth = (window as any).ethereum;
      const provider = new ethers.BrowserProvider(eth);
      const c = new ethers.Contract(CONTRACT_ADDRESS, ABI, provider);
      const logs = await provider.getLogs({ address: CONTRACT_ADDRESS, fromBlock: 0n, toBlock: 'latest' });

      const nodesMap: Record<string, any> = {};
      const edgesArr: any[] = [];

      for(const l of logs){
        let parsed = null;
        try{ parsed = c.interface.parseLog(l); }catch(e){ parsed = null; }
        if(!parsed) continue;
        if(parsed.name === 'LotCreated'){
          const id = parsed.args[0];
          const qty = BigInt(parsed.args[1].toString());
          const owner = parsed.args[2];
          nodesMap[id] = { ...(nodesMap[id]||{}), id, qty: Number(qty), owner };
        }else if(parsed.name === 'LotTransferred'){
          const parent = parsed.args[0];
          const child = parsed.args[1];
          const qty = BigInt(parsed.args[2].toString());
          const owner = parsed.args[3];
          edgesArr.push({ from: parent, to: child, qty: Number(qty) });
          nodesMap[child] = { ...(nodesMap[child]||{}), id: child, qty: Number(qty), owner };
          if(!nodesMap[parent]) nodesMap[parent] = { id: parent };
        }else if(parsed.name === 'BrewLogged'){
          const id = parsed.args[0];
          const brewer = parsed.args[1];
          nodesMap[id] = { ...(nodesMap[id]||{}), id, brewer };
        }
      }

      const allIds = Object.keys(nodesMap);
      const childSet = new Set(edgesArr.map(e=>e.to));
      const roots = allIds.filter(id=> !childSet.has(id));

      const depths: Record<string, number> = {};
      const q = [...roots];
      for(const r of roots) depths[r]=0;
      while(q.length){
        const n = q.shift()!;
        const d = depths[n];
        for(const e of edgesArr.filter(x=> x.from === n)){
          if(depths[e.to] === undefined || depths[e.to] < d+1){ depths[e.to] = d+1; q.push(e.to); }
        }
      }

      const groups: Record<number,string[]> = {};
      for(const id of allIds){ const d = depths[id] ?? 0; groups[d] = groups[d]||[]; groups[d].push(id); }

      const width = 900; const levelHeight = 120;
      const pos: Record<string, {x:number,y:number}> = {};
      Object.keys(groups).forEach(dStr=>{
        const d = Number(dStr); const ids = groups[d];
        const spacing = width / (ids.length + 1);
        ids.forEach((id,i)=> pos[id] = { x: Math.round((i+1)*spacing), y: 50 + d*levelHeight });
      });

      const nodesArr = allIds.map(id=>{ const p = pos[id] || { x: Math.round(900/2), y:50 }; return ({ ...nodesMap[id], x: p.x, y: p.y }); });
      const ownerMap: Record<string, number> = {};
      for(const id of Object.keys(nodesMap)){
        const n = nodesMap[id];
        if(n && n.owner && typeof n.qty === 'number'){
          ownerMap[n.owner] = (ownerMap[n.owner] || 0) + n.qty;
        }
      }
      const ownerTotalsArr = Object.entries(ownerMap).map(([owner,total])=>({ owner, total }));
      setOwnerTotals(ownerTotalsArr);
      setNodes(nodesArr);
      setEdges(edgesArr);
    }catch(err:any){ 
      console.error(err); 
      alert('Failed to load admin graph: ' + (err?.message || String(err))); 
    } finally {
      setLoading(false);
    }
  }

  function showTooltip(e:any, node:any){
    const qtyDisplay = node.qty != null ? `${node.qty} g (${(node.qty/1000).toFixed(3)} kg)` : 'N/A';
    const html = `<strong>${node.id}</strong><br/>qty: ${qtyDisplay}<br/>owner: ${node.owner??'N/A'}${node.brewer?'<br/>brewer: '+node.brewer:''}`;
    setTooltip({ show:true, x: e.clientX + 10, y: e.clientY + 10, html });
  }
  function hideTooltip(){ setTooltip({ show:false, x:0, y:0, html:'' }); }

  return(
    <div className="app-container">
      <div className="app-header">
        <div className="app-content" style={{padding: '1.5rem 1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
          <div>
            <h1 style={{margin: 0, fontSize: '1.75rem'}}>⚙️ Admin</h1>
            <p style={{margin: '0.5rem 0 0 0', color: 'var(--text-light)'}}>Supply chain graph and analytics</p>
          </div>
          <button 
            onClick={loadGraph}
            className="btn-secondary"
            disabled={loading}
          >
            {loading ? '⏳ Loading...' : '🔄 Refresh'}
          </button>
        </div>
      </div>

      <div className="app-content">
        <div style={{maxWidth: '1000px', margin: '0 auto'}}>
          {/* Owner Stock Summary */}
          {ownerTotals.length > 0 && (
            <div className="card" style={{marginBottom: '2rem'}}>
              <h2 style={{marginTop: 0}}>📊 Stock by Owner</h2>
              <div style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '1rem'}}>
                {ownerTotals.map(o=> (
                  <div 
                    key={o.owner}
                    style={{
                      padding: '1rem',
                      background: 'var(--bg-tertiary)',
                      border: '1px solid var(--border)',
                      borderRadius: '8px'
                    }}
                  >
                    <p style={{margin: '0 0 0.5rem 0', fontSize: '0.85rem', color: 'var(--text-light)'}}>Owner</p>
                    <code style={{fontSize: '0.75rem', wordBreak: 'break-all'}}>{o.owner.slice(0, 20)}...</code>
                    <p style={{margin: '0.75rem 0 0 0', fontSize: '1.25rem', fontWeight: 600, color: 'var(--primary)'}}>
                      {(o.total/1000).toFixed(3)} kg
                    </p>
                    <p style={{margin: '0.25rem 0 0 0', fontSize: '0.75rem', color: 'var(--text-light)'}}>
                      ({o.total} g)
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Supply Chain Visualization */}
          <div className="card" style={{marginBottom: '2rem'}}>
            <h2 style={{marginTop: 0}}>🔗 Supply Chain Graph</h2>
            <p style={{color: 'var(--text-light)', marginBottom: '1rem'}}>
              {nodes.length} lots | {edges.length} transfers
            </p>
            
            {nodes.length === 0 ? (
              <div style={{
                padding: '2rem',
                background: 'var(--bg-tertiary)',
                borderRadius: '8px',
                textAlign: 'center',
                color: 'var(--text-light)'
              }}>
                <p style={{margin: 0}}>No lots created yet. Start by creating a harvest!</p>
              </div>
            ) : (
              <div style={{
                background: 'var(--bg-tertiary)',
                borderRadius: '8px',
                border: '1px solid var(--border)',
                overflow: 'auto',
                padding: '1rem'
              }}>
                <svg width={900} height={600} style={{minWidth: '100%', display: 'block'}}>
                  {/* Draw edges (connections) */}
                  {edges.map((edge,i)=>{
                    const from = nodes.find(n=> n.id === edge.from);
                    const to = nodes.find(n=> n.id === edge.to);
                    if(!from || !to) return null;
                    return (
                      <line 
                        key={i} 
                        x1={from.x} 
                        y1={from.y} 
                        x2={to.x} 
                        y2={to.y} 
                        stroke="var(--border)" 
                        strokeWidth={2}
                      />
                    );
                  })}
                  
                  {/* Draw nodes (lots) */}
                  {nodes.map((n:any)=>(
                    <g key={n.id}>
                      <circle 
                        cx={n.x} 
                        cy={n.y} 
                        r={18} 
                        fill="var(--primary)"
                        opacity={0.8}
                        style={{cursor: 'pointer'}}
                        onMouseEnter={(e)=>showTooltip(e,n)} 
                        onMouseMove={(e)=>showTooltip(e,n)} 
                        onMouseLeave={hideTooltip}
                      />
                      <text 
                        x={n.x} 
                        y={n.y+36} 
                        textAnchor="middle" 
                        fontSize={11}
                        fill="var(--text-h)"
                        style={{pointerEvents: 'none', fontSize: '0.75rem'}}
                      >
                        {n.id.slice(0, 12)}...
                      </text>
                    </g>
                  ))}
                </svg>
              </div>
            )}

            {/* Tooltip */}
            {tooltip.show && (
              <div style={{
                position:'fixed',
                left:tooltip.x,
                top:tooltip.y,
                background: 'var(--bg)',
                padding: '0.75rem',
                border: '1px solid var(--border)',
                borderRadius: '6px',
                boxShadow: 'var(--shadow-lg)',
                zIndex: 3000,
                fontSize: '0.85rem',
                maxWidth: '250px',
                wordBreak: 'break-word'
              }} 
              dangerouslySetInnerHTML={{__html:tooltip.html}} 
              />
            )}
          </div>

          {/* Info Box */}
          <div className="card" style={{background: 'var(--bg-tertiary)', marginBottom: '2rem'}}>
            <h3 style={{marginTop: 0}}>💡 Graph Information</h3>
            <ul style={{margin: '1rem 0', paddingLeft: '1.5rem', lineHeight: '1.8'}}>
              <li>🔵 <strong>Blue circles</strong> represent individual coffee lots</li>
              <li>🔗 <strong>Lines</strong> show transfers between lots (supply chain flow)</li>
              <li>Hover over circles to see lot details</li>
              <li>Levels show progression through the supply chain (farmers → roasters → brewers)</li>
              <li>Use "Refresh" button to update with latest blockchain data</li>
            </ul>
          </div>

          {/* Actions */}
          <div style={{display: 'flex', gap: '1rem', justifyContent: 'center'}}>
            <Link to="/" className="btn-primary">🏠 Home</Link>
            <Link to="/dashboard" className="btn-secondary">📊 Dashboard</Link>
          </div>
        </div>
      </div>

      <div className="app-footer">
        <p>⚙️ Admin View | Coffee Traceability</p>
      </div>
    </div>
  );
}

export default Admin;
