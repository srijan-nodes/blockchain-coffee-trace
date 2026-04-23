import React, { useEffect, useState } from 'react';
import { getWallet } from '../utils';
import { INITIAL_ACCOUNT_ORDER, ACCOUNT_ALIASES } from '../initialAccounts';

export default function QuickAccountSwitchView(){
  const [currentAddr, setCurrentAddr] = useState('');
  const [currentName, setCurrentName] = useState('');
  const [isOpen, setIsOpen] = useState(false);

  useEffect(()=>{
    getWallet().then(w => {
      if(w) {
        const addr = w.address.toLowerCase();
        setCurrentAddr(addr);
        setCurrentName(ACCOUNT_ALIASES[addr] || addr.slice(0, 8));
      }
    });
  },[]);

  function switchAccount(addr: string){
    localStorage.setItem('selectedAccount', addr.toLowerCase()); 
    window.location.reload(); 
  }

  return (
    <div style={{position:'fixed', left:16, top:16, zIndex:2000}}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        style={{
          padding: '0.75rem 1rem',
          background: 'var(--primary)',
          color: 'white',
          border: 'none',
          borderRadius: '8px',
          cursor: 'pointer',
          fontWeight: 500,
          fontSize: '0.9rem',
          boxShadow: 'var(--shadow)',
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem'
        }}
      >
        <span>👤</span>
        <span>{currentName.slice(0, 15)}</span>
      </button>

      {isOpen && (
        <div style={{
          position: 'absolute',
          top: '100%',
          left: 0,
          marginTop: '0.5rem',
          background: 'var(--bg)',
          border: '1px solid var(--border)',
          borderRadius: '8px',
          boxShadow: 'var(--shadow-lg)',
          minWidth: '280px',
          maxHeight: '500px',
          overflowY: 'auto',
          zIndex: 2001
        }}>
          {/* Current Account */}
          <div style={{padding: '0.75rem', borderBottom: '1px solid var(--border)', background: 'var(--accent-bg)'}}>
            <p style={{margin: '0 0 0.25rem 0', fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-light)', textTransform: 'uppercase'}}>
              ✓ Current Account
            </p>
            <p style={{margin: '0', fontSize: '0.95rem', fontWeight: 600}}>{currentName}</p>
            <code style={{fontSize: '0.7rem', wordBreak: 'break-all', display: 'block', color: 'var(--text-light)', marginTop: '0.25rem'}}>
              {currentAddr.slice(0, 16)}...
            </code>
          </div>

          {/* Switch Account */}
          <div style={{padding: '0.5rem'}}>
            <p style={{margin: '0.5rem 0.5rem 0 0.5rem', fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-light)', textTransform: 'uppercase'}}>
              Switch to:
            </p>
            {INITIAL_ACCOUNT_ORDER.map((addr, idx) => {
              const addrLower = addr.toLowerCase();
              const name = ACCOUNT_ALIASES[addrLower] || `Account ${idx}`;
              const isActive = currentAddr === addrLower;
              return (
                <button
                  key={addr}
                  onClick={() => switchAccount(addr)}
                  style={{
                    width: '100%',
                    padding: '0.75rem 0.5rem',
                    margin: '0.25rem 0',
                    border: 'none',
                    borderRadius: '6px',
                    background: isActive ? 'var(--primary)' : 'var(--bg-secondary)',
                    color: isActive ? 'white' : 'var(--text)',
                    cursor: 'pointer',
                    fontSize: '0.9rem',
                    textAlign: 'left',
                    fontWeight: isActive ? 600 : 400,
                    transition: 'all 0.2s'
                  }}
                >
                  {name}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
