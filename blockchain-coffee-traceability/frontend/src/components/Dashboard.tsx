import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getWallet } from '../utils';
import { ACCOUNT_ALIASES } from '../initialAccounts';

export default function DashboardView(){
  const navigate = useNavigate();
  const [wallet, setWallet] = React.useState<any>(null);

  React.useEffect(() => {
    const selectedAddr = localStorage.getItem('selectedAccount');
    if (selectedAddr) {
      setWallet({ address: selectedAddr });
    } else {
      getWallet().then(w => {
        if (w) setWallet(w);
        else navigate('/');
      });
    }
  }, [navigate]);

  if (!wallet) return (
    <div className="app-container">
      <div className="app-header">
        <div className="app-content"><h1 style={{margin: 0}}>Dashboard</h1></div>
      </div>
      <div className="app-content">
        <div className="card">
          <p>Loading... <Link to="/">Go home</Link></p>
        </div>
      </div>
    </div>
  );

  const addr = wallet.address.toLowerCase();
  const accountName = ACCOUNT_ALIASES[addr] || addr;

  function logout(){ 
    if(window.confirm('Logout?')) {
      localStorage.removeItem('selectedAccount'); 
      navigate('/'); 
    }
  }

  return (
    <div className="app-container">
      <div className="app-header">
        <div className="app-content" style={{padding: '1.5rem 1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
          <div>
            <h1 style={{margin: 0, fontSize: '1.75rem'}}>📊 Dashboard</h1>
            <p style={{margin: '0.5rem 0 0 0', color: 'var(--text-light)'}}>Welcome, {accountName}</p>
          </div>
          <button className="btn-secondary" onClick={logout}>Logout</button>
        </div>
      </div>

      <div className="app-content">
        <div style={{maxWidth: '900px', margin: '0 auto'}}>
          {/* Account Info */}
          <div className="card" style={{marginBottom: '2rem'}}>
            <h2 style={{marginTop: 0}}>👤 Your Account</h2>
            <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem'}}>
              <div>
                <p style={{fontSize: '0.9rem', color: 'var(--text-light)', marginBottom: '0.25rem'}}>Account Name</p>
                <h3 style={{margin: 0, fontSize: '1.25rem'}}>{accountName}</h3>
              </div>
              <div>
                <p style={{fontSize: '0.9rem', color: 'var(--text-light)', marginBottom: '0.25rem'}}>Wallet Address</p>
                <code style={{fontSize: '0.85rem', wordBreak: 'break-all'}}>{addr}</code>
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="card">
            <h2 style={{marginTop: 0}}>🔗 Actions</h2>
            <div style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '1rem'}}>
              <Link to="/farmer" className="btn-primary" style={{display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem', textAlign: 'center'}}>
                🌾 Farmer
              </Link>
              <Link to="/roaster" className="btn-primary" style={{display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem', textAlign: 'center'}}>
                🔥 Roaster
              </Link>
              <Link to="/brewer" className="btn-primary" style={{display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem', textAlign: 'center'}}>
                ☕ Brewer
              </Link>
              <Link to="/rating" className="btn-primary" style={{display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem', textAlign: 'center'}}>
                ⭐ Rating
              </Link>
              <Link to="/sell" className="btn-secondary" style={{display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem', textAlign: 'center'}}>
                🛒 Sell
              </Link>
              <Link to="/verify" className="btn-secondary" style={{display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem', textAlign: 'center'}}>
                🔍 Verify
              </Link>
              <Link to="/admin" className="btn-secondary" style={{display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem', textAlign: 'center'}}>
                📈 Admin
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div className="app-footer">
        <p>☕ Coffee Traceability System</p>
      </div>
    </div>
  );
}