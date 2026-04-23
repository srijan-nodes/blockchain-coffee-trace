import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { getContract } from '../utils';

export default function VerifyView(){
  const { id } = useParams();
  const [lot,setLot]=useState<any>();
  const [parents,setParents]=useState<string[]>([]);
  const [children,setChildren]=useState<string[]>([]);
  const [brews,setBrews]=useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  async function load(){
    try{
      setLoading(true);
      const c = await getContract(); if(!c) return;
      const lotData = await c.getLot(id);
      setLot(lotData);
      const parentsData = await c.getParents(id);
      setParents(parentsData || []);
      const childrenData = await c.getChildren(id);
      setChildren(childrenData || []);
      const brewsData = await c.getBrews(id);
      setBrews(brewsData || []);
    } catch(err: any) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(()=>{ if(id) load(); },[id]);

  if(loading) {
    return (
      <div className="app-container">
        <div className="app-header">
          <div className="app-content"><h1 style={{margin: 0}}>🔍 Traceability</h1></div>
        </div>
        <div className="app-content">
          <div className="card" style={{textAlign: 'center'}}>
            <p>⏳ Loading lot information...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="app-container">
      <div className="app-header">
        <div className="app-content" style={{padding: '1.5rem 1rem'}}>
          <h1 style={{margin: 0, fontSize: '1.75rem'}}>🔍 Traceability</h1>
          <p style={{margin: '0.5rem 0 0 0', color: 'var(--text-light)'}}>Track coffee supply chain</p>
        </div>
      </div>

      <div className="app-content">
        <div style={{maxWidth: '800px', margin: '0 auto'}}>
          {/* Lot Info */}
          {lot && (
            <div className="card" style={{marginBottom: '2rem'}}>
              <h2 style={{marginTop: 0}}>📦 Lot Information</h2>
              
              <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', marginBottom: '1.5rem'}}>
                <div>
                  <p style={{fontSize: '0.9rem', color: 'var(--text-light)', marginBottom: '0.25rem'}}>Lot ID</p>
                  <code style={{fontSize: '1.1rem', fontWeight: 600}}>{id}</code>
                </div>
                
                <div>
                  <p style={{fontSize: '0.9rem', color: 'var(--text-light)', marginBottom: '0.25rem'}}>Quantity</p>
                  <p style={{margin: 0, fontSize: '1.1rem', fontWeight: 600}}>{(Number(lot[1])/1000).toFixed(3)} kg</p>
                </div>
              </div>

              <div style={{marginBottom: '1.5rem'}}>
                <p style={{fontSize: '0.9rem', color: 'var(--text-light)', marginBottom: '0.25rem'}}>Owner Address</p>
                <code style={{fontSize: '0.85rem', wordBreak: 'break-all'}}>{lot[2]}</code>
              </div>

              {lot[3] && (
                <div>
                  <p style={{fontSize: '0.9rem', color: 'var(--text-light)', marginBottom: '0.25rem'}}>Metadata CID</p>
                  <code style={{fontSize: '0.85rem'}}>{lot[3]}</code>
                </div>
              )}
            </div>
          )}

          {/* Supply Chain */}
          <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem', marginBottom: '2rem'}}>
            {/* Parents */}
            <div className="card">
              <h2 style={{marginTop: 0}}>☝️ Parent Lots ({parents.length})</h2>
              {parents.length === 0 ? (
                <p style={{color: 'var(--text-light)', textStyle: 'italic'}}>This is an origin lot</p>
              ) : (
                <div style={{display: 'flex', flexDirection: 'column', gap: '0.75rem'}}>
                  {parents.map(p=>(
                    <Link 
                      key={p} 
                      to={`/verify/${p}`}
                      style={{
                        padding: '0.75rem',
                        background: 'var(--accent-bg)',
                        border: '1px solid var(--accent-border)',
                        borderRadius: '6px',
                        color: 'var(--primary)',
                        textDecoration: 'none',
                        fontSize: '0.9rem',
                        wordBreak: 'break-all'
                      }}
                    >
                      {p}
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {/* Children */}
            <div className="card">
              <h2 style={{marginTop: 0}}>👇 Child Lots ({children.length})</h2>
              {children.length === 0 ? (
                <p style={{color: 'var(--text-light)', textStyle: 'italic'}}>No downstream lots yet</p>
              ) : (
                <div style={{display: 'flex', flexDirection: 'column', gap: '0.75rem'}}>
                  {children.map(c=>(
                    <Link 
                      key={c} 
                      to={`/verify/${c}`}
                      style={{
                        padding: '0.75rem',
                        background: 'var(--accent-bg)',
                        border: '1px solid var(--accent-border)',
                        borderRadius: '6px',
                        color: 'var(--primary)',
                        textDecoration: 'none',
                        fontSize: '0.9rem',
                        wordBreak: 'break-all'
                      }}
                    >
                      {c}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Brew Records */}
          {brews.length > 0 && (
            <div className="card" style={{marginBottom: '2rem'}}>
              <h2 style={{marginTop: 0}}>☕ Brew Records ({brews.length})</h2>
              <div style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: '1rem'}}>
                {brews.map((b,i)=>(
                  <div key={i} style={{
                    padding: '1rem',
                    background: 'var(--bg-tertiary)',
                    borderRadius: '8px',
                    border: '1px solid var(--border)'
                  }}>
                    <p style={{margin: '0 0 0.5rem 0', fontSize: '0.9rem', color: 'var(--text-light)'}}>Brew #{i+1}</p>
                    <code style={{fontSize: '0.8rem', wordBreak: 'break-word'}}>
                      {typeof b === 'string' ? b.slice(0, 50) + (b.length > 50 ? '...' : '') : JSON.stringify(b).slice(0, 50) + '...'}
                    </code>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Back Links */}
          <div style={{display: 'flex', gap: '1rem', justifyContent: 'center'}}>
            <Link to="/" className="btn-primary">🏠 Home</Link>
            <Link to="/dashboard" className="btn-secondary">📊 Dashboard</Link>
          </div>
        </div>
      </div>

      <div className="app-footer">
        <p>🔍 Traceability View | Coffee Traceability</p>
      </div>
    </div>
  );
}
