import React, { useState } from 'react';
import { User, Mail, Lock, ShieldCheck, UserPlus, Warehouse, RefreshCw } from 'lucide-react';
import { useInventory } from '../context/InventoryContext';

export default function Register({ setAuthView }) {
  const { registerUser } = useInventory();
  
  // Fields state
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [role, setRole] = useState('Inventory Manager');
  
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    setErrorMsg('');

    // Form validations
    if (password.length < 6) {
      setErrorMsg('Password must be at least 6 characters long.');
      return;
    }

    if (password !== passwordConfirm) {
      setErrorMsg('Passwords do not match! Please check password entries.');
      return;
    }

    setLoading(true);
    setTimeout(() => {
      const success = registerUser(username, email, password, role);
      setLoading(false);
      if (success) {
        // Automatically redirects to the app via context state trigger (currentUser set)
      }
    }, 800);
  };

  return (
    <div className="auth-page-container">
      <style>{`
        .auth-page-container {
          display: flex;
          align-items: center;
          justify-content: center;
          min-height: 100vh;
          width: 100vw;
          position: fixed;
          top: 0;
          left: 0;
          z-index: 9999;
          background: radial-gradient(circle at 50% 50%, var(--bg-secondary) 0%, var(--bg-primary) 100%);
          padding: 20px;
        }

        .auth-card {
          width: 100%;
          max-width: 460px;
          animation: slideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }

        .auth-logo {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 12px;
          margin-bottom: 20px;
        }

        .auth-logo h1 {
          font-size: 26px;
          font-weight: 800;
          background: linear-gradient(135deg, var(--text-primary) 30%, var(--primary) 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
        }

        .input-icon-wrapper {
          position: relative;
          display: flex;
          align-items: center;
        }

        .input-icon {
          position: absolute;
          left: 14px;
          color: var(--text-muted);
        }

        .auth-input {
          padding-left: 44px;
        }

        .alert-error {
          background: var(--danger-light);
          color: var(--danger);
          border: 1px solid rgba(239, 68, 68, 0.2);
          border-radius: var(--radius-md);
          padding: 10px 14px;
          font-size: 13px;
          font-weight: 550;
          display: flex;
          align-items: center;
          gap: 8px;
          margin-bottom: 16px;
        }
      `}</style>

      <div className="glass-card auth-card">
        {/* Logo */}
        <div className="auth-logo">
          <Warehouse size={36} style={{ color: 'var(--primary)' }} />
          <h1>ApexStock</h1>
        </div>

        <div style={{ textAlign: 'center', marginBottom: '20px' }}>
          <h2 style={{ fontSize: '20px', fontWeight: 700, color: 'var(--text-primary)' }}>Create Manager Account</h2>
          <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginTop: '4px' }}>
            Register to set up your catalog warehouse node profiles.
          </p>
        </div>

        {errorMsg && (
          <div className="alert-error">
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          
          <div className="form-group">
            <label className="form-label">Full Name</label>
            <div className="input-icon-wrapper">
              <User size={16} className="input-icon" />
              <input 
                type="text" 
                className="form-input auth-input" 
                required 
                placeholder="e.g. Richard Hendricks" 
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                disabled={loading}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Email Address</label>
            <div className="input-icon-wrapper">
              <Mail size={16} className="input-icon" />
              <input 
                type="email" 
                className="form-input auth-input" 
                required 
                placeholder="e.g. richard@hooli.com" 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={loading}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Assigned Role</label>
              <div className="input-icon-wrapper">
                <ShieldCheck size={16} className="input-icon" />
                <select 
                  className="form-input auth-input"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  disabled={loading}
                  style={{ cursor: 'pointer' }}
                >
                  <option value="Inventory Manager">Inventory Manager</option>
                  <option value="Administrator">Administrator</option>
                  <option value="Warehouse Supervisor">Warehouse Supervisor</option>
                </select>
              </div>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Password</label>
              <div className="input-icon-wrapper">
                <Lock size={16} className="input-icon" />
                <input 
                  type="password" 
                  className="form-input auth-input" 
                  required 
                  placeholder="Min 6 chars" 
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={loading}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Confirm Password</label>
              <div className="input-icon-wrapper">
                <Lock size={16} className="input-icon" />
                <input 
                  type="password" 
                  className="form-input auth-input" 
                  required 
                  placeholder="Re-enter password" 
                  value={passwordConfirm}
                  onChange={(e) => setPasswordConfirm(e.target.value)}
                  disabled={loading}
                />
              </div>
            </div>
          </div>

          <button 
            type="submit" 
            className="btn btn-primary" 
            style={{ width: '100%', padding: '12px', marginTop: '8px' }}
            disabled={loading}
          >
            {loading ? (
              <RefreshCw className="animate-spin" size={18} style={{ animation: 'spin 1s linear infinite' }} />
            ) : (
              <>
                <UserPlus size={18} style={{ marginRight: '8px' }} /> Register Account
              </>
            )}
          </button>

          <div style={{ textAlign: 'center', marginTop: '12px', fontSize: '13px', color: 'var(--text-muted)' }}>
            Already registered?{' '}
            <button 
              type="button" 
              onClick={() => setAuthView('login')}
              style={{ background: 'none', border: 'none', color: 'var(--primary)', cursor: 'pointer', fontWeight: 600 }}
            >
              Sign In Here
            </button>
          </div>
        </form>
      </div>

      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
