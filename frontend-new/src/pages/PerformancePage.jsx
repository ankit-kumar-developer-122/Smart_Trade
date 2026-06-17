import React, { useState, useEffect } from 'react';
import { TrendingUp, TrendingDown, Activity, Target, BarChart3, Wallet, Shield, Award } from 'lucide-react';

export default function PerformancePage() {
  const [portfolio, setPortfolio] = useState(null);
  const [history, setHistory] = useState([]);

  useEffect(() => {
    Promise.all([
      fetch('http://localhost:8000/api/trading/portfolio').then(r => r.json()),
      fetch('http://localhost:8000/api/trading/history').then(r => r.json()),
    ]).then(([port, hist]) => {
      setPortfolio(port);
      setHistory(hist.history || []);
    }).catch(console.error);
  }, []);

  const wins = history.filter(t => t.pnl > 0);
  const losses = history.filter(t => t.pnl <= 0);
  const totalProfit = wins.reduce((s, t) => s + t.pnl, 0);
  const totalLoss = Math.abs(losses.reduce((s, t) => s + t.pnl, 0));
  const avgWin = wins.length ? totalProfit / wins.length : 0;
  const avgLoss = losses.length ? totalLoss / losses.length : 0;
  const largestWin = wins.length ? Math.max(...wins.map(t => t.pnl)) : 0;
  const largestLoss = losses.length ? Math.min(...losses.map(t => t.pnl)) : 0;

  return (
    <div className="flex flex-col gap-6 animate-fade-in stagger">
      <div className="page-header">
        <h1 className="page-title">Performance Analytics</h1>
        <p className="page-subtitle">Track your trading performance and identify areas for improvement</p>
      </div>

      <div className="metrics-grid">
        <div className="metric-card">
          <div className="metric-label">
            <div style={{display:'flex', alignItems:'center', gap:'0.5rem'}}><Wallet size={14} className="text-accent" /> Portfolio Value</div>
          </div>
          <div className="metric-value mono">${(portfolio?.balance ?? 0).toLocaleString(undefined, {maximumFractionDigits:0})}</div>
          <div className={`metric-change ${(portfolio?.returnPercent ?? 0) >= 0 ? 'positive' : 'negative'}`}>
            {(portfolio?.returnPercent ?? 0) >= 0 ? '+' : ''}{portfolio?.returnPercent ?? 0}% return
          </div>
        </div>
        
        <div className="metric-card">
          <div className="metric-label">
            <div style={{display:'flex', alignItems:'center', gap:'0.5rem'}}><Target size={14} className="text-warning" /> Win Rate</div>
          </div>
          <div className="metric-value">{portfolio?.winRate ?? 0}%</div>
          <div className="metric-change" style={{ color: 'var(--text-secondary)' }}>
            {portfolio?.winningTrades ?? 0}W / {portfolio?.losingTrades ?? 0}L
          </div>
        </div>
        
        <div className="metric-card">
          <div className="metric-label">
            <div style={{display:'flex', alignItems:'center', gap:'0.5rem'}}><Activity size={14} style={{ color: 'var(--purple)' }} /> Sharpe Ratio</div>
          </div>
          <div className="metric-value">{portfolio?.sharpeRatio ?? 0}</div>
          <div className="metric-change" style={{ color: 'var(--text-secondary)' }}>Risk-adjusted return</div>
        </div>
        
        <div className="metric-card">
          <div className="metric-label">
            <div style={{display:'flex', alignItems:'center', gap:'0.5rem'}}><Shield size={14} className="text-danger" /> Max Drawdown</div>
          </div>
          <div className="metric-value text-danger">{portfolio?.maxDrawdown ?? 0}%</div>
          <div className="metric-change" style={{ color: 'var(--text-secondary)' }}>Peak to trough</div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.5rem' }}>
        
        {/* Winning Trades */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <h3 className="card-title flex items-center gap-2" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <TrendingUp size={16} className="text-success"/> Winning Trades
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Count</span><span style={{ fontWeight: 700 }} className="text-success">{wins.length}</span></div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Total Profit</span><span className="mono text-success" style={{ fontWeight: 700 }}>+${totalProfit.toFixed(2)}</span></div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Average Win</span><span className="mono text-success" style={{ fontSize: '0.85rem' }}>+${avgWin.toFixed(2)}</span></div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Largest Win</span><span className="mono text-success" style={{ fontSize: '0.85rem' }}>+${largestWin.toFixed(2)}</span></div>
          </div>
        </div>

        {/* Losing Trades */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <h3 className="card-title flex items-center gap-2" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <TrendingDown size={16} className="text-danger"/> Losing Trades
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Count</span><span style={{ fontWeight: 700 }} className="text-danger">{losses.length}</span></div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Total Loss</span><span className="mono text-danger" style={{ fontWeight: 700 }}>-${totalLoss.toFixed(2)}</span></div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Average Loss</span><span className="mono text-danger" style={{ fontSize: '0.85rem' }}>-${avgLoss.toFixed(2)}</span></div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Largest Loss</span><span className="mono text-danger" style={{ fontSize: '0.85rem' }}>-${Math.abs(largestLoss).toFixed(2)}</span></div>
          </div>
        </div>

        {/* Summary */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <h3 className="card-title flex items-center gap-2" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Award size={16} className="text-accent"/> Summary
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Total Trades</span><span style={{ fontWeight: 700 }}>{portfolio?.totalTrades ?? 0}</span></div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Open Positions</span><span style={{ fontWeight: 700 }}>{portfolio?.openPositions ?? 0}</span></div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Profit Factor</span><span className="mono" style={{ fontSize: '0.85rem' }}>{totalLoss > 0 ? (totalProfit / totalLoss).toFixed(2) : '∞'}</span></div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Net P&L</span>
              <span className={`mono ${((portfolio?.totalPnl ?? 0) >= 0) ? 'text-success' : 'text-danger'}`} style={{ fontWeight: 700 }}>
                {(portfolio?.totalPnl ?? 0) >= 0 ? '+' : ''}${(portfolio?.totalPnl ?? 0).toFixed(2)}
              </span>
            </div>
          </div>
        </div>

      </div>

      <div className="card" style={{ padding: 0 }}>
        <div className="card-header" style={{ padding: '1.5rem 1.5rem 0', marginBottom: '1rem' }}>
          <h3 className="card-title flex items-center gap-2" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <BarChart3 size={18} className="text-accent"/> Recent Trades
          </h3>
        </div>
        <div className="table-wrap" style={{ maxHeight: '350px', overflowY: 'auto' }}>
          <table className="data-table">
            <thead><tr><th>Symbol</th><th>Side</th><th>Entry</th><th>Exit</th><th>P&L</th><th>Time</th></tr></thead>
            <tbody>
              {history.length === 0 ? (
                <tr><td colSpan={6} style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-secondary)' }}>No completed trades yet. Start paper trading to see your performance.</td></tr>
              ) : history.slice(0, 20).map((t, i) => (
                <tr key={i}>
                  <td style={{ fontWeight: 700 }}>{t.symbol}</td>
                  <td><span className={`badge ${t.side === 'BUY' ? 'badge-buy' : 'badge-sell'}`}>{t.side}</span></td>
                  <td className="mono">${t.entryPrice?.toFixed(2)}</td>
                  <td className="mono">${t.exitPrice?.toFixed(2)}</td>
                  <td className={`mono ${t.pnl >= 0 ? 'text-success' : 'text-danger'}`} style={{ fontWeight: 700 }}>
                    {t.pnl >= 0 ? '+' : ''}${t.pnl?.toFixed(2)}
                  </td>
                  <td style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>{t.exitTime ? new Date(t.exitTime).toLocaleDateString() : ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
