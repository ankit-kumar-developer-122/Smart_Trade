import React, { useState, useEffect } from 'react';
import { Zap, BarChart3, TrendingUp, TrendingDown } from 'lucide-react';

export default function BacktestPage() {
  const [strategies, setStrategies] = useState({});
  const [symbol, setSymbol] = useState('AAPL');
  const [strategy, setStrategy] = useState('macd_crossover');
  const [period, setPeriod] = useState('1y');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState(null);

  useEffect(() => {
    fetch('http://localhost:8000/api/trading/strategies')
      .then(res => res.json())
      .then(data => {
        if (data.strategies) setStrategies(data.strategies);
      })
      .catch(console.error);
  }, []);

  const runBacktest = async () => {
    setLoading(true);
    setResults(null);
    try {
      const res = await fetch('http://localhost:8000/api/trading/backtest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ symbol, strategy, period })
      });
      const data = await res.json();
      setResults(data);
    } catch(e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const periods = [
    { label: '6 Months', val: '6mo' },
    { label: '1 Year', val: '1y' },
    { label: '2 Years', val: '2y' },
    { label: '5 Years', val: '5y' },
  ];

  return (
    <div className="flex flex-col gap-6 animate-fade-in stagger">
      <div className="page-header">
        <h1 className="page-title">Strategy Backtesting</h1>
        <p className="page-subtitle">Test trading strategies against historical data</p>
      </div>

      <div className="card" style={{ display: 'flex', gap: '1rem', alignItems: 'flex-end', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', flex: '1 1 200px' }}>
          <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 500 }}>Symbol</label>
          <input type="text" className="input" value={symbol} onChange={(e) => setSymbol(e.target.value.toUpperCase())} />
        </div>
        
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', flex: '1 1 200px' }}>
          <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 500 }}>Strategy</label>
          <select className="input" value={strategy} onChange={(e) => setStrategy(e.target.value)}>
            {Object.entries(strategies).map(([id, s]) => (
              <option key={id} value={id}>{s.name}</option>
            ))}
          </select>
        </div>
        
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', flex: '1 1 200px' }}>
          <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 500 }}>Period</label>
          <select className="input" value={period} onChange={(e) => setPeriod(e.target.value)}>
            {periods.map(p => <option key={p.val} value={p.val}>{p.label}</option>)}
          </select>
        </div>
        
        <button onClick={runBacktest} disabled={loading} className="btn btn-primary" style={{ height: '42px', flex: '0 0 auto' }}>
          <Zap size={16}/> {loading ? 'Running...' : 'Run Backtest'}
        </button>
      </div>

      {results && results.metrics && (
        <>
          <div className="metrics-grid">
            <div className="metric-card">
              <div className="metric-label">Total Return</div>
              <div className={`metric-value ${results.metrics.totalReturn >= 0 ? 'text-success' : 'text-danger'}`}>
                {results.metrics.totalReturn >= 0 ? '+' : ''}{results.metrics.totalReturn}%
              </div>
            </div>
            <div className="metric-card">
              <div className="metric-label">Win Rate</div>
              <div className="metric-value">{results.metrics.winRate}%</div>
            </div>
            <div className="metric-card">
              <div className="metric-label">Sharpe Ratio</div>
              <div className="metric-value">{results.metrics.sharpeRatio}</div>
            </div>
            <div className="metric-card">
              <div className="metric-label">Max Drawdown</div>
              <div className="metric-value text-danger">{results.maxDrawdown}%</div>
            </div>
            <div className="metric-card">
              <div className="metric-label">Profit Factor</div>
              <div className="metric-value">{results.metrics.profitFactor}</div>
            </div>
            <div className="metric-card">
              <div className="metric-label">CAGR</div>
              <div className="metric-value">{results.metrics.cagr}%</div>
            </div>
            <div className="metric-card">
              <div className="metric-label">Sortino Ratio</div>
              <div className="metric-value">{results.metrics.sortinoRatio}</div>
            </div>
            <div className="metric-card">
              <div className="metric-label">Total Trades</div>
              <div className="metric-value">{results.totalTrades}</div>
            </div>
          </div>

          <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Initial Capital</span>
              <span className="mono" style={{ fontSize: '1.5rem', fontWeight: 700 }}>${results.initialCapital?.toLocaleString()}</span>
            </div>
            
            <div style={{ width: '60px', textAlign: 'center' }}>
              {results.finalCapital > results.initialCapital ? (
                <TrendingUp size={32} className="text-success" />
              ) : (
                <TrendingDown size={32} className="text-danger" />
              )}
            </div>
            
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
              <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Final Capital</span>
              <span className={`mono ${results.finalCapital > results.initialCapital ? 'text-success' : 'text-danger'}`} style={{ fontSize: '1.5rem', fontWeight: 700 }}>
                ${results.finalCapital?.toLocaleString()}
              </span>
            </div>
          </div>

          <div className="card" style={{ padding: 0 }}>
            <div className="card-header" style={{ padding: '1.5rem 1.5rem 0', marginBottom: '1rem' }}>
              <h3 className="card-title flex items-center gap-2" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <BarChart3 size={18} className="text-accent"/> Trade Log
              </h3>
            </div>
            <div className="table-wrap" style={{ maxHeight: '400px', overflowY: 'auto' }}>
              <table className="data-table">
                <thead>
                  <tr><th>Entry Date</th><th>Exit Date</th><th>Entry Price</th><th>Exit Price</th><th>P&L</th><th>Duration</th></tr>
                </thead>
                <tbody>
                  {(results.trades || []).map((t, i) => (
                    <tr key={i}>
                      <td>{t.entryDate}</td>
                      <td>{t.exitDate}</td>
                      <td className="mono">${t.entryPrice?.toFixed(2)}</td>
                      <td className="mono">${t.exitPrice?.toFixed(2)}</td>
                      <td className={`mono ${t.pnl >= 0 ? 'text-success' : 'text-danger'}`} style={{ fontWeight: 700 }}>
                        {t.pnl >= 0 ? '+' : ''}${t.pnl?.toFixed(2)} ({t.pnlPercent?.toFixed(1)}%)
                      </td>
                      <td style={{ color: 'var(--text-tertiary)' }}>{t.duration} bars</td>
                    </tr>
                  ))}
                  {(results.trades || []).length === 0 && (
                    <tr><td colSpan={6} style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-secondary)' }}>No trades generated.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {results?.error && (
        <div className="card" style={{ borderColor: 'rgba(239,68,68,0.3)' }}>
          <p className="text-danger">{results.error}</p>
        </div>
      )}
    </div>
  );
}
