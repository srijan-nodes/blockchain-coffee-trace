import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getWallet } from '../utils';
import { ACCOUNT_ALIASES, INITIAL_ACCOUNT_ORDER } from '../initialAccounts';

export default function Home(){
  const [currentAddr,setCurrentAddr] = useState('');
  const [currentName,setCurrentName] = useState('');
  const navigate = useNavigate();

  useEffect(()=>{
    getWallet().then(w => {
      if(w) {
        const addr = w.address.toLowerCase();
        setCurrentAddr(addr);
        setCurrentName(ACCOUNT_ALIASES[addr] || addr);
      }
    });
  },[]);

  async function onConnect(){
    const w = await getWallet(); 
    if(!w) return; 
    const addr = w.address.toLowerCase();
    setCurrentAddr(addr);
    setCurrentName(ACCOUNT_ALIASES[addr] || addr);
  }

  async function selectAccount(addr: string){
    const addrLow = addr.toLowerCase();
    // Check if MetaMask is currently connected to this account
    const currentWallet = await getWallet();
    if (!currentWallet) return;
    
    const currentAddr = currentWallet.address.toLowerCase();
    if (currentAddr !== addrLow) {
      alert(`❌ Account mismatch!\n\nYou selected: ${ACCOUNT_ALIASES[addrLow] || addrLow}\nMetaMask is connected to: ${ACCOUNT_ALIASES[currentAddr] || currentAddr}\n\nPlease manually switch MetaMask to the account you want to use.`);
      return;
    }
    
    // Only store if MetaMask matches
    localStorage.setItem('selectedAccount', addrLow);
    setCurrentAddr(addrLow);
    setCurrentName(ACCOUNT_ALIASES[addrLow] || addrLow);
  }

  function goToDashboard(){
    if(!currentAddr){ alert('Select or connect an account'); return; }
    navigate('/dashboard');
  }

  return (
    <div className="app-container">
      <div className="app-header">
        <div className="app-content" style={{padding: '1.5rem 1rem'}}>
          <h1 style={{fontSize: '1.75rem', margin: 0}}>☕ Coffee Traceability</h1>
          <p style={{margin: '0.5rem 0 0 0', color: 'var(--text-light)', fontSize: '1rem'}}>Track coffee from farm to cup with blockchain</p>
        </div>
      </div>

      <div className="app-content">
        <div style={{maxWidth: '900px', margin: '0 auto'}}>
          {/* Main Action Section */}
          <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem', marginBottom: '3rem'}}>
            {/* Left: Select Account */}
            <div className="card">
              <h2 style={{marginTop: 0}}>👤 Select Account</h2>
              <p style={{color: 'var(--text-light)'}}>Choose your hardcoded account</p>
              
              <div className="form-group">
                <label htmlFor="account-select" style={{fontSize: '0.95rem'}}>Account</label>
                <select 
                  id="account-select"
                  value={currentAddr} 
                  onChange={e=>selectAccount(e.target.value)}
                  style={{fontSize: '1rem'}}
                >
                  <option value=''>-- select account --</option>
                  {INITIAL_ACCOUNT_ORDER.map(addr=>{ 
                    const addrLow = addr.toLowerCase();
                    return <option key={addr} value={addr}>{ACCOUNT_ALIASES[addrLow]}</option>
                  })}
                </select>
              </div>

              <button 
                className="btn-primary btn-block"
                onClick={goToDashboard}
              >
                Login to Dashboard
              </button>
            </div>

            {/* Right: Connection */}
            <div className="card">
              <h2 style={{marginTop: 0}}>🔐 Wallet Connection</h2>
              <p style={{color: 'var(--text-light)'}}>Connect your Web3 wallet</p>

              <button className="btn-primary btn-block" onClick={onConnect}>
                Connect MetaMask
              </button>

              {currentAddr && (
                <div style={{marginTop: '1rem', padding: '1rem', background: 'var(--accent-bg)', borderRadius: '8px', border: '1px solid var(--accent-border)'}}>
                  <p style={{margin: '0 0 0.5rem 0', fontSize: '0.9rem', color: 'var(--text-light)'}}>Connected:</p>
                  <p style={{margin: 0, fontSize: '1rem', fontWeight: 600}}>{currentName}</p>
                  <code style={{fontSize: '0.75rem', wordBreak: 'break-all', display: 'block', marginTop: '0.5rem', color: 'var(--text-light)'}}>{currentAddr}</code>
                </div>
              )}
            </div>
          </div>

          {/* Available Accounts */}
          <div style={{marginBottom: '3rem'}}>
            <h2 style={{marginBottom: '1.5rem'}}>📋 Available Accounts</h2>
            <div style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1.5rem'}}>
              {INITIAL_ACCOUNT_ORDER.map((addr, idx)=>{
                const addrLow = addr.toLowerCase();
                const name = ACCOUNT_ALIASES[addrLow];
                const [role, roleNum] = name.split(' - ');
                return (
                  <div key={addr} className="card" style={{paddingTop: '1.5rem', paddingBottom: '1.5rem'}}>
                    <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '1rem'}}>
                      <h4 style={{margin: 0, fontSize: '1.1rem'}}>{name}</h4>
                      <span style={{display: 'inline-block', background: 'var(--primary)', color: 'white', padding: '0.25rem 0.75rem', borderRadius: '999px', fontSize: '0.75rem', fontWeight: 600}}>
                        #{roleNum}
                      </span>
                    </div>
                    <code style={{fontSize: '0.75rem', wordBreak: 'break-all'}}>{addrLow.slice(0, 20)}...</code>
                    <button 
                      className="btn-secondary" 
                      onClick={() => selectAccount(addr)}
                      style={{marginTop: '1rem', width: '100%'}}
                    >
                      Use This Account
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <div className="app-footer">
        <p>☕ Coffee Traceability System | Powered by Blockchain</p>
      </div>
    </div>
  );
}
