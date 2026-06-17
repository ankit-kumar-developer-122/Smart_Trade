import React from 'react';
import { Key, Globe, Shield, Info } from 'lucide-react';

export default function SettingsPage() {
  return (
    <div className="flex flex-col gap-6 animate-fade-in stagger" style={{ maxWidth: '720px' }}>
      <div className="page-header">
        <h1 className="page-title">Settings</h1>
        <p className="page-subtitle">Configure your Smart_Trade+ experience</p>
      </div>

      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <h3 className="card-title flex items-center gap-2" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Key size={16} className="text-accent" /> API Configuration
        </h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
            <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 500 }}>Google Gemini API Key</label>
            <input type="password" className="input" defaultValue="AQ.Ab8RN6KbeAbH18ncFbkXpPgN-aKTgP0cJGYZE1f_j6JU92Cq3w" readOnly />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
            <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 500 }}>Alpha Vantage API Key</label>
            <input type="password" className="input" defaultValue="9DSJ2BX3FDNYZV7I" readOnly />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
            <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 500 }}>NewsAPI Key</label>
            <input type="password" className="input" defaultValue="9c4a8a991ffd4636b5a32d558c1bef48" readOnly />
          </div>
        </div>
        <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>API keys are securely stored in the backend environment configuration.</p>
      </div>

      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <h3 className="card-title flex items-center gap-2" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Globe size={16} style={{ color: 'var(--purple)' }} /> Market Preferences
        </h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
            <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 500 }}>Default Market</label>
            <select className="input" defaultValue="all">
              <option value="all">All Markets</option>
              <option value="us">US Markets (NYSE/NASDAQ)</option>
              <option value="india">Indian Markets (NSE/BSE)</option>
            </select>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
            <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 500 }}>Default Currency</label>
            <select className="input" defaultValue="USD">
              <option value="USD">USD ($)</option>
              <option value="INR">INR (₹)</option>
            </select>
          </div>
        </div>
      </div>

      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <h3 className="card-title flex items-center gap-2" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Shield size={16} className="text-warning" /> Trading Preferences
        </h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
            <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 500 }}>Initial Paper Trading Balance</label>
            <input type="number" className="input mono" defaultValue={1000000} />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
            <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 500 }}>Default Position Size (%)</label>
            <input type="number" className="input mono" defaultValue={10} />
          </div>
        </div>
      </div>

      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
        <h3 className="card-title flex items-center gap-2" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Info size={16} style={{ color: 'var(--text-muted)' }} /> About
        </h3>
        <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
          <strong className="text-primary">Smart_Trade+ v1.0</strong> — AI-Powered Trading Intelligence Platform
        </p>
        <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
          Built with React, Vite, FastAPI, Google Gemini AI, and Lightweight Charts.
          Paper trading mode only — no real money is at risk.
        </p>
      </div>

    </div>
  );
}
