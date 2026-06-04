import React, { useState } from 'react';
import { Mail, Lock, LogIn, Key, Warehouse, RefreshCw } from 'lucide-react';
import { useInventory } from '../context/InventoryContext';

export default function Login({ setAuthView }) {
  const { loginUser } = useInventory();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!email.trim() || !password) return;

    setLoading(true);
    // Simulate brief network delay for visuals
    setTimeout(() => {
      const success = loginUser(email, password);
      setLoading(false);
    }, 800);
  };

  const handleFillDemoAdmin = () => {
    setEmail('admin@apex.com');
    setPassword('password');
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
          max-width: 440px;
          animation: slideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }

        .auth-logo {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 12px;
          margin-bottom: 24px;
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

        .demo-badge {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 6px 12px;
          background: var(--primary-light);
          color: var(--primary);
          border-radius: var(--radius-sm);
          font-size: 11px;
          font-weight: 600;
          cursor: pointer;
          border: 1px dashed var(--primary);
          transition: all var(--transition-fast);
          margin-top: 4px;
        }

        .demo-badge:hover {
          background: var(--primary);
          color: #fff;
          border-style: solid;
        }
      `}</style>

      <div className="glass-card auth-card">
        {/* Logo */}
        <div className="auth-logo">
          <Warehouse size={36} style={{ color: 'var(--primary)' }} />
          <h1>ApexStock</h1>
        </div>

        <div style={{ textAlign: 'center', marginBottom: '28px' }}>
          <h2 style={{ fontSize: '20px', fontWeight: 700, color: 'var(--text-primary)' }}>Welcome Back</h2>
          <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginTop: '4px' }}>
            Sign in to manage catalog items and view warehouse ledger reports.
          </p>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div className="form-group">
            <label className="form-label">Email Address</label>
            <div className="input-icon-wrapper">
              <Mail size={16} className="input-icon" />
              <input 
                type="email" 
                className="form-input auth-input" 
                required 
                placeholder="e.g. manager@apex.com" 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={loading}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Password</label>
            <div className="input-icon-wrapper">
              <Lock size={16} className="input-icon" />
              <input 
                type="password" 
                className="form-input auth-input" 
                required 
                placeholder="••••••••" 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={loading}
              />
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
                <LogIn size={18} style={{ marginRight: '8px' }} /> Access System
              </>
            )}
          </button>

          {/* Preset trigger for showcases */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', alignItems: 'center', marginTop: '12px', borderTop: '1px solid var(--border-color)', paddingTop: '16px' }}>
            <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Or use demo Administrator credentials:</span>
            <div onClick={handleFillDemoAdmin} className="demo-badge">
              <Key size={12} /> Auto-fill Demo Admin
            </div>
          </div>

          <div style={{ textAlign: 'center', marginTop: '16px', fontSize: '13px', color: 'var(--text-muted)' }}>
            Need a manager account?{' '}
            <button 
              type="button" 
              onClick={() => setAuthView('register')}
              style={{ background: 'none', border: 'none', color: 'var(--primary)', cursor: 'pointer', fontWeight: 600 }}
            >
              Register Here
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
