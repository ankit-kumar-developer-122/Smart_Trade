import React, { useState, useEffect } from 'react';
import { Wallet, TrendingUp, Activity, ArrowUpRight, ArrowDownRight, X, AlertCircle } from 'lucide-react';

const SYMBOL_CATEGORIES = {
  'US Equities': ['AAPL', 'MSFT', 'GOOGL', 'AMZN', 'NVDA', 'TSLA'],
  'Indian Equities': ['RELIANCE.NS', 'TCS.NS', 'INFY.NS', 'HDFCBANK.NS', '^NSEI'],
  'Crypto': ['BTC-USD', 'BTC-INR', 'ETH-USD', 'ETH-INR'],
  'Forex': ['EURUSD=X', 'GBPUSD=X', 'USDJPY=X', 'USDINR=X'],
  'Commodities': ['GC=F', 'CL=F']
};

export default function TradingPage() {
  const [positions, setPositions] = useState([]);
  const [portfolio, setPortfolio] = useState(null);
  const [history, setHistory] = useState([]);
  const [symbol, setSymbol] = useState('AAPL');
  const [qty, setQty] = useState(10);
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState('positions');
  const [errorMsg, setErrorMsg] = useState(null);

  const fetchData = async () => {
    try {
      const [posRes, portRes, histRes] = await Promise.all([
        fetch('http://localhost:8000/api/trading/positions'),
        fetch('http://localhost:8000/api/trading/portfolio'),
        fetch('http://localhost:8000/api/trading/history'),
      ]);
      const posData = await posRes.json();
      const portData = await portRes.json();
      const histData = await histRes.json();
      
      setPositions(posData.positions || []);
      setPortfolio(portData);
      setHistory(histData.history || []);
    } catch(e) { 
      console.error(e); 
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 10000);
    return () => clearInterval(interval);
  }, []);

  const handleTrade = async (side) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch('http://localhost:8000/api/trading/order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ symbol, side, quantity: qty })
      });
      const data = await res.json();
      if (data.error) {
        setErrorMsg(data.error);
      } else {
        await fetchData();
      }
    } catch(e) { 
      console.error(e);
      setErrorMsg("Failed to place order.");
    } finally { 
      setLoading(false); 
    }
  };

  const closePosition = async (id) => {
    await fetch(`http://localhost:8000/api/trading/position/${id}`, { method: 'DELETE' });
    await fetchData();
  };

  return (
    <div className="flex flex-col gap-6 animate-fade-in stagger">
      <div className="page-header">
        <h1 className="page-title">Paper Trading</h1>
        <p className="page-subtitle">Simulate trades without risking capital</p>
      </div>

      {/* Metrics Grid */}
      <div className="metrics-grid">
        <div className="metric-card">
          <div className="metric-label">
            <div style={{display:'flex', alignItems:'center', gap:'0.5rem'}}>
              <Wallet size={16} className="text-accent" />
              Balance
            </div>
          </div>
          <div className="metric-value mono">${portfolio?.balance?.toLocaleString(undefined,{maximumFractionDigits:0}) || 0}</div>
        </div>
        
        <div className="metric-card">
          <div className="metric-label">
            <div style={{display:'flex', alignItems:'center', gap:'0.5rem'}}>
              <TrendingUp size={16} className={portfolio?.totalPnl >= 0 ? "text-success" : "text-danger"} />
              Total P&L
            </div>
          </div>
          <div className={`metric-value mono ${portfolio?.totalPnl >= 0 ? 'text-success' : 'text-danger'}`}>
            {portfolio?.totalPnl >= 0 ? '+' : ''}${portfolio?.totalPnl?.toFixed(2) || '0.00'}
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-label">Win Rate</div>
          <div className="metric-value">{portfolio?.winRate || 0}%</div>
        </div>

        <div className="metric-card">
          <div className="metric-label">Total Trades</div>
          <div className="metric-value">{portfolio?.totalTrades || 0}</div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 3fr', gap: '1.5rem' }}>
        
        {/* Order Form */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', height: 'fit-content' }}>
          <h2 className="card-title flex items-center gap-2" style={{ display:'flex', alignItems:'center', gap:'0.5rem' }}>
            <Activity size={18} className="text-accent" />
            New Order
          </h2>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
            <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 500 }}>Symbol</label>
            <select 
              className="input" 
              value={symbol} 
              onChange={(e) => setSymbol(e.target.value)}
            >
              {Object.entries(SYMBOL_CATEGORIES).map(([category, symbols]) => (
                <optgroup key={category} label={category}>
                  {symbols.map(sym => (
                    <option key={sym} value={sym}>{sym}</option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
            <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 500 }}>Quantity</label>
            <input type="number" className="input" value={qty} onChange={(e) => setQty(Number(e.target.value))} />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginTop: '0.5rem' }}>
            <button onClick={() => handleTrade('BUY')} disabled={loading} className="btn btn-buy" style={{ padding: '0.75rem' }}>
              <ArrowUpRight size={16}/> BUY
            </button>
            <button onClick={() => handleTrade('SELL')} disabled={loading} className="btn btn-sell" style={{ padding: '0.75rem' }}>
              <ArrowDownRight size={16}/> SELL
            </button>
          </div>
          
          <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textAlign: 'center' }}>
            Orders execute at market price. Paper trading only.
          </p>

          {errorMsg && (
            <div style={{ padding: '0.75rem', borderRadius: '8px', backgroundColor: 'rgba(239, 68, 68, 0.1)', color: 'var(--danger)', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.5rem' }}>
              <AlertCircle size={16} />
              {errorMsg}
            </div>
          )}
        </div>

        {/* Positions & History */}
        <div className="card" style={{ padding: 0, display: 'flex', flexDirection: 'column' }}>
          <div className="tabs">
            <button 
              className={`tab-btn ${tab === 'positions' ? 'active' : ''}`}
              onClick={() => setTab('positions')}
            >
              Open Positions ({positions.length})
            </button>
            <button 
              className={`tab-btn ${tab === 'history' ? 'active' : ''}`}
              onClick={() => setTab('history')}
            >
              Trade History ({history.length})
            </button>
          </div>

          <div className="table-wrap">
            {tab === 'positions' ? (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Symbol</th><th>Side</th><th>Qty</th><th>Entry</th><th>Current</th><th>P&L</th><th></th>
                  </tr>
                </thead>
                <tbody>
                  {positions.length === 0 ? (
                    <tr><td colSpan={7} style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-secondary)' }}>No open positions. Place a trade to get started.</td></tr>
                  ) : positions.map(p => (
                    <tr key={p.id}>
                      <td style={{ fontWeight: 700 }}>{p.symbol}</td>
                      <td><span className={`badge ${p.side === 'BUY' ? 'badge-buy' : 'badge-sell'}`}>{p.side}</span></td>
                      <td>{p.quantity}</td>
                      <td className="mono">${p.entryPrice?.toFixed(2)}</td>
                      <td className="mono">${p.currentPrice?.toFixed(2)}</td>
                      <td className="mono" style={{ fontWeight: 700, color: p.pnl >= 0 ? 'var(--success)' : 'var(--danger)' }}>
                        {p.pnl >= 0 ? '+' : ''}${p.pnl?.toFixed(2)} ({p.pnlPercent?.toFixed(2)}%)
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <button onClick={() => closePosition(p.id)} className="btn btn-ghost" style={{ padding: '0.3rem 0.6rem', fontSize: '0.75rem' }}>
                          <X size={14}/> Close
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Symbol</th><th>Side</th><th>Entry</th><th>Exit</th><th>P&L</th><th>Time</th>
                  </tr>
                </thead>
                <tbody>
                  {history.length === 0 ? (
                    <tr><td colSpan={6} style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-secondary)' }}>No trade history yet.</td></tr>
                  ) : history.map((t, i) => (
                    <tr key={i}>
                      <td style={{ fontWeight: 700 }}>{t.symbol}</td>
                      <td><span className={`badge ${t.side === 'BUY' ? 'badge-buy' : 'badge-sell'}`}>{t.side}</span></td>
                      <td className="mono">${t.entryPrice?.toFixed(2)}</td>
                      <td className="mono">${t.exitPrice?.toFixed(2)}</td>
                      <td className="mono" style={{ fontWeight: 700, color: t.pnl >= 0 ? 'var(--success)' : 'var(--danger)' }}>
                        {t.pnl >= 0 ? '+' : ''}${t.pnl?.toFixed(2)}
                      </td>
                      <td style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>{t.exitTime ? new Date(t.exitTime).toLocaleString() : ''}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
