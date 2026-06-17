import React, { useEffect, useRef, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { createChart, ColorType, CandlestickSeries, LineSeries } from 'lightweight-charts';
import { TrendingUp, TrendingDown, Activity, ArrowRight, Zap, Target } from 'lucide-react';

const SYMBOL_CATEGORIES = {
  'US Equities': ['AAPL', 'MSFT', 'GOOGL', 'AMZN', 'NVDA', 'TSLA'],
  'Indian Equities': ['RELIANCE.NS', 'TCS.NS', 'INFY.NS', 'HDFCBANK.NS', '^NSEI'],
  'Crypto': ['BTC-USD', 'BTC-INR', 'ETH-USD', 'ETH-INR'],
  'Forex': ['EURUSD=X', 'GBPUSD=X', 'USDJPY=X', 'USDINR=X'],
  'Commodities': ['GC=F', 'CL=F']
};

export default function ChartPage() {
  const { symbol = 'AAPL' } = useParams();
  const navigate = useNavigate();
  const chartContainerRef = useRef(null);
  const chartRef = useRef(null);
  const seriesRef = useRef(null);
  const srLinesRef = useRef([]);
  const overlaysRef = useRef({});
  const [loading, setLoading] = useState(true);
  const [timeframe, setTimeframe] = useState('1d');
  const [data, setData] = useState([]);
  const [indicators, setIndicators] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [price, setPrice] = useState({ current: 0, change: 0, changePercent: 0 });
  const [showSR, setShowSR] = useState(false);
  const [showPatterns, setShowPatterns] = useState(false);
  const [fetchError, setFetchError] = useState(null);
  const [activeOverlays, setActiveOverlays] = useState({
    sma_20: false, sma_50: false, sma_200: false,
    ema_9: false, ema_21: false,
    vwap: false, supertrend: false, bollinger: false
  });
  
  const [qty, setQty] = useState(1);
  const [tradeLoading, setTradeLoading] = useState(false);
  const [tradeError, setTradeError] = useState(null);
  const [tradeSuccess, setTradeSuccess] = useState(null);

  const handleTrade = async (side) => {
    setTradeLoading(true);
    setTradeError(null);
    setTradeSuccess(null);
    try {
      const res = await fetch('http://localhost:8000/api/trading/order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ symbol, side, quantity: qty })
      });
      const resData = await res.json();
      if (resData.error) {
        setTradeError(resData.error);
      } else {
        setTradeSuccess(`Successfully placed ${side} order for ${qty} ${symbol}`);
        setTimeout(() => setTradeSuccess(null), 3000);
      }
    } catch(e) { 
      setTradeError("Failed to place order.");
    } finally { 
      setTradeLoading(false); 
    }
  };

  useEffect(() => {
    let isMounted = true;
    const fetchData = async (isSilent = false) => {
      if (!isSilent) setLoading(true);
      try {
        // Calculate period based on timeframe
        let periodStr = '1y';
        if (timeframe === '1m') periodStr = '5d';
        else if (timeframe === '5m') periodStr = '1mo';
        else if (timeframe === '15m' || timeframe === '1h') periodStr = '3mo';

        const [candlesRes, indRes] = await Promise.all([
          fetch(`http://localhost:8000/api/market/candles/${symbol}?interval=${timeframe}&period=${periodStr}`),
          fetch(`http://localhost:8000/api/market/indicators/${symbol}?interval=${timeframe}&period=${periodStr}`)
        ]);

        if (!isMounted) return;
        setFetchError(null);

        const candlesData = await candlesRes.json();
        const indData = await indRes.json();

        if (candlesData.error) {
          setFetchError(candlesData.error);
          setLoading(false);
          return;
        }

        if (candlesData.candles && candlesData.candles.length > 0) {
          const formattedData = candlesData.candles.map(c => {
            let timeVal = c.time;
            if (timeframe === '1d' || timeframe === '1wk' || timeframe === '1mo') {
              timeVal = typeof c.time === 'number' 
                ? new Date(c.time * 1000).toISOString().split('T')[0] 
                : c.time.split('T')[0];
            } else {
              timeVal = typeof c.time === 'string' ? Math.floor(new Date(c.time).getTime() / 1000) : c.time;
            }
            
            return {
              time: timeVal,
              open: c.open,
              high: c.high,
              low: c.low,
              close: c.close
            };
          });
          setData(formattedData);
          
          const last = formattedData[formattedData.length - 1];
          const prev = formattedData[formattedData.length - 2] || last;
          const change = last.close - prev.close;
          setPrice({
            current: last.close,
            change,
            changePercent: (change / prev.close) * 100
          });
        } else {
          setFetchError("Market data currently unavailable for this timeframe. (Possibly delisted or no trades in period)");
        }
        
        setIndicators(indData);
        setLoading(false); // Stop loading early since chart is ready
        
        // Fetch AI analysis asynchronously without blocking the chart, and ONLY if not silently polling
        if (!isSilent) {
          fetch(`http://localhost:8000/api/ai/analyze/${symbol}?interval=${timeframe}&period=${periodStr}`)
            .then(res => res.json())
            .then(analysisData => {
              if (isMounted) setAnalysis(analysisData);
            })
            .catch(e => console.error("AI Analysis fetch error", e));
        }

      } catch (e) {
        console.error(e);
        if (isMounted) {
          setFetchError("Unable to connect to market data server. Retrying...");
          setLoading(false);
        }
      }
    };
    
    fetchData();
    const intervalId = setInterval(() => fetchData(true), 15000); // Update every 15 seconds silently
    
    return () => { 
      isMounted = false; 
      clearInterval(intervalId);
    };
  }, [symbol, timeframe]);

  useEffect(() => {
    if (!chartContainerRef.current || data.length === 0) return;

    const chart = createChart(chartContainerRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: 'transparent' },
        textColor: '#8892a4',
      },
      grid: {
        vertLines: { color: 'rgba(255, 255, 255, 0.06)' },
        horzLines: { color: 'rgba(255, 255, 255, 0.06)' },
      },
      crosshair: {
        mode: 0,
      },
      rightPriceScale: {
        borderColor: 'rgba(255, 255, 255, 0.06)',
      },
      timeScale: {
        borderColor: 'rgba(255, 255, 255, 0.06)',
      },
      width: chartContainerRef.current.clientWidth,
      height: chartContainerRef.current.clientHeight,
    });

    const series = chart.addSeries(CandlestickSeries, {
      upColor: '#10b981',
      downColor: '#ef4444',
      borderVisible: false,
      wickUpColor: '#10b981',
      wickDownColor: '#ef4444',
    });

    series.setData(data);
    chartRef.current = chart;
    seriesRef.current = series;

    const handleResize = () => {
      chart.applyOptions({ width: chartContainerRef.current.clientWidth, height: chartContainerRef.current.clientHeight });
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      chart.remove();
      seriesRef.current = null;
      overlaysRef.current = {};
    };
  }, [data]);

  useEffect(() => {
    if (!chartRef.current || !indicators || !indicators.trend || !indicators.volatility || data.length === 0) return;

    const chart = chartRef.current;
    
    // Helper to sync overlay data
    const syncOverlay = (key, color, lineWidth, dataSource, lineStyle = 0) => {
      const isActive = key.startsWith('bb_') ? activeOverlays.bollinger : activeOverlays[key];
      if (isActive) {
        if (!overlaysRef.current[key]) {
          overlaysRef.current[key] = chart.addSeries(LineSeries, { color, lineWidth, lineStyle, crosshairMarkerVisible: false });
        }
        const overlayData = data.map((d, i) => ({
          time: d.time,
          value: dataSource[i] !== null ? dataSource[i] : undefined
        })).filter(d => d.value !== undefined && !isNaN(d.value));
        overlaysRef.current[key].setData(overlayData);
      } else {
        if (overlaysRef.current[key]) {
          chart.removeSeries(overlaysRef.current[key]);
          overlaysRef.current[key] = null;
        }
      }
    };

    const t = indicators.trend;
    const v = indicators.volatility;

    syncOverlay('sma_20', '#3b82f6', 1, t.sma_20 || []);
    syncOverlay('sma_50', '#8b5cf6', 1.5, t.sma_50 || []);
    syncOverlay('sma_200', '#f59e0b', 2, t.sma_200 || []);
    syncOverlay('ema_9', '#ec4899', 1, t.ema_9 || []);
    syncOverlay('ema_21', '#14b8a6', 1, t.ema_21 || []);
    syncOverlay('vwap', '#f97316', 2, t.vwap || []);
    syncOverlay('supertrend', '#84cc16', 2, t.supertrend || []);

    syncOverlay('bb_upper', '#06b6d4', 1, v.bb_upper || [], 2);
    syncOverlay('bb_middle', '#06b6d4', 1, v.bb_middle || [], 0);
    syncOverlay('bb_lower', '#06b6d4', 1, v.bb_lower || [], 2);
    if (!activeOverlays.bollinger) {
      ['bb_upper', 'bb_middle', 'bb_lower'].forEach(k => {
        if (overlaysRef.current[k]) {
          chart.removeSeries(overlaysRef.current[k]);
          delete overlaysRef.current[k];
        }
      });
    }

  }, [activeOverlays, indicators, data]);

  useEffect(() => {
    if (!seriesRef.current || !indicators?.structure?.support_resistance) return;
    
    // Clear old lines
    srLinesRef.current.forEach(line => {
      try { seriesRef.current.removePriceLine(line); } catch(e) {}
    });
    srLinesRef.current = [];

    if (showSR) {
      const { support, resistance } = indicators.structure.support_resistance;
      (support || []).forEach(price => {
        const line = seriesRef.current.createPriceLine({
          price: price,
          color: '#10b981',
          lineWidth: 2,
          lineStyle: 2,
          axisLabelVisible: true,
          title: 'Support',
        });
        srLinesRef.current.push(line);
      });
      (resistance || []).forEach(price => {
        const line = seriesRef.current.createPriceLine({
          price: price,
          color: '#ef4444',
          lineWidth: 2,
          lineStyle: 2,
          axisLabelVisible: true,
          title: 'Resistance',
        });
        srLinesRef.current.push(line);
      });
    }
  }, [showSR, indicators, data]);

  const timeframes = ['1m', '5m', '15m', '1h', '1d'];

  return (
    <div className="flex flex-col gap-6 animate-fade-in" style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <div className="card card-header" style={{ marginBottom: 0, padding: '1rem 1.5rem', display: 'flex', alignItems: 'center', gap: '1.5rem', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <select 
            className="input" 
            style={{ fontSize: '1.25rem', fontWeight: 700, padding: '0.4rem 0.8rem', width: '220px', height: '42px', backgroundColor: 'var(--bg-card-hover)', border: '1px solid var(--border)', borderRadius: '8px' }}
            value={symbol.toUpperCase()}
            onChange={(e) => navigate(`/chart/${e.target.value}`)}
          >
            {Object.entries(SYMBOL_CATEGORIES).map(([category, symbols]) => (
              <optgroup key={category} label={category}>
                {symbols.map(sym => (
                  <option key={sym} value={sym}>{sym}</option>
                ))}
              </optgroup>
            ))}
          </select>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span className="mono" style={{ fontSize: '1.25rem', fontWeight: 700 }}>${price.current.toFixed(2)}</span>
            <span className="mono text-success" style={{ fontSize: '0.8rem', color: price.change >= 0 ? 'var(--success)' : 'var(--danger)' }}>
              {price.change >= 0 ? '+' : ''}{price.change.toFixed(2)} ({price.changePercent >= 0 ? '+' : ''}{price.changePercent.toFixed(2)}%)
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', marginLeft: 'auto' }}>
          {timeframes.map(tf => (
            <button
              key={tf}
              className={`btn ${timeframe === tf ? 'btn-primary' : 'btn-ghost'}`}
              style={{ padding: '0.4rem 0.8rem' }}
              onClick={() => setTimeframe(tf)}
            >
              {tf.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      <div style={{ display: 'flex', gap: '1.5rem', flex: 1, minHeight: 0 }}>
        {/* Chart Area */}
        <div className="card" style={{ flex: 1, padding: '1rem', minHeight: '400px', display: 'flex', flexDirection: 'column', position: 'relative' }}>
          {loading && (
            <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(10,12,16,0.6)', zIndex: 10 }}>
              <div className="spinner"></div>
            </div>
          )}
          {fetchError ? (
            <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--danger)' }}>
              <div style={{ textAlign: 'center' }}>
                <p style={{ fontWeight: 600, marginBottom: '0.5rem' }}>{fetchError}</p>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Try selecting a different timeframe or symbol.</p>
              </div>
            </div>
          ) : (
            <div ref={chartContainerRef} style={{ flex: 1, position: 'relative' }} />
          )}
        </div>

        {/* Sidebar */}
        <div style={{ width: '280px', display: 'flex', flexDirection: 'column', gap: '1rem', overflowY: 'auto' }}>
          
          {/* AI Signal */}
          <div className="signal-card">
            <div className="signal-header">
              <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)' }}>AI ANALYSIS</span>
              <span className={`badge badge-${analysis?.action?.toLowerCase() || 'neutral'}`}>
                {analysis?.action || 'WAIT'}
              </span>
            </div>
            
            <div style={{ fontSize: '1.5rem', fontWeight: 700, margin: '0.5rem 0', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Zap size={20} className="text-accent" />
              {analysis?.confidence || 0}% Conf
            </div>

            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.5, marginBottom: '1rem' }}>
              {analysis?.summary || 'Analyzing current market structures...'}
            </p>
          </div>

          {/* Quick Trade */}
          <div className="card" style={{ padding: '1.25rem' }}>
            <h3 style={{ fontSize: '0.9rem', fontWeight: 600, marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Target size={16} className="text-accent" /> Quick Trade
            </h3>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <input 
                  type="number" 
                  className="input" 
                  value={qty} 
                  onChange={(e) => setQty(Number(e.target.value))}
                  min="1"
                  style={{ width: '100%' }}
                />
              </div>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button 
                  className="btn btn-primary" 
                  style={{ flex: 1, backgroundColor: 'var(--success)', borderColor: 'var(--success)' }}
                  onClick={() => handleTrade('BUY')}
                  disabled={tradeLoading}
                >
                  BUY
                </button>
                <button 
                  className="btn btn-primary" 
                  style={{ flex: 1, backgroundColor: 'var(--danger)', borderColor: 'var(--danger)' }}
                  onClick={() => handleTrade('SELL')}
                  disabled={tradeLoading}
                >
                  SELL
                </button>
              </div>

              {tradeError && (
                <div style={{ padding: '0.5rem', borderRadius: '4px', backgroundColor: 'rgba(239, 68, 68, 0.1)', color: 'var(--danger)', fontSize: '0.75rem', textAlign: 'center' }}>
                  {tradeError}
                </div>
              )}
              {tradeSuccess && (
                <div style={{ padding: '0.5rem', borderRadius: '4px', backgroundColor: 'rgba(16, 185, 129, 0.1)', color: 'var(--success)', fontSize: '0.75rem', textAlign: 'center' }}>
                  {tradeSuccess}
                </div>
              )}
            </div>
            
            <Link to="/trading" className="btn btn-ghost" style={{ width: '100%', marginTop: '1rem', fontSize: '0.8rem' }}>
              Advanced Trading <ArrowRight size={14} />
            </Link>
          </div>

          {/* Indicators */}
          <div className="card" style={{ padding: '1.25rem' }}>
            <h3 style={{ fontSize: '0.9rem', fontWeight: 600, marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Activity size={16} className="text-accent" /> Technicals
            </h3>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {[
                { name: 'RSI (14)', val: indicators?.summary?.rsi ? indicators.summary.rsi.toFixed(2) : '--' },
                { name: 'MACD', val: indicators?.summary?.macd ? indicators.summary.macd.toFixed(4) : '--' },
                { name: 'EMA (9)', val: indicators?.summary?.ema9 ? indicators.summary.ema9.toFixed(2) : '--' },
                { name: 'SMA (20)', val: indicators?.summary?.sma20 ? indicators.summary.sma20.toFixed(2) : '--' },
                { name: 'SMA (50)', val: indicators?.summary?.sma50 ? indicators.summary.sma50.toFixed(2) : '--' },
                { name: 'ATR (14)', val: indicators?.summary?.atr ? indicators.summary.atr.toFixed(2) : '--' },
              ].map((ind, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{ind.name}</span>
                  <span className="mono" style={{ fontSize: '0.85rem', fontWeight: 500 }}>{ind.val}</span>
                </div>
              ))}
            </div>

            <div style={{ marginTop: '1.5rem', paddingTop: '1rem', borderTop: '1px solid var(--border)' }}>
              <h3 style={{ fontSize: '0.9rem', fontWeight: 600, marginBottom: '0.75rem' }}>Chart Overlays</h3>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                {[
                  { id: 'sma_20', label: 'SMA 20' },
                  { id: 'sma_50', label: 'SMA 50' },
                  { id: 'sma_200', label: 'SMA 200' },
                  { id: 'ema_9', label: 'EMA 9' },
                  { id: 'ema_21', label: 'EMA 21' },
                  { id: 'vwap', label: 'VWAP' },
                  { id: 'supertrend', label: 'Supertrend' },
                  { id: 'bollinger', label: 'Bollinger' },
                ].map(overlay => (
                  <label key={overlay.id} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.75rem', cursor: 'pointer' }}>
                    <input 
                      type="checkbox" 
                      checked={activeOverlays[overlay.id]} 
                      onChange={(e) => setActiveOverlays({...activeOverlays, [overlay.id]: e.target.checked})} 
                      style={{ accentColor: 'var(--accent)', width: '12px', height: '12px' }}
                    />
                    {overlay.label}
                  </label>
                ))}
              </div>
            </div>

            <div style={{ marginTop: '1.5rem', paddingTop: '1rem', borderTop: '1px solid var(--border)' }}>
              <h3 style={{ fontSize: '0.9rem', fontWeight: 600, marginBottom: '0.75rem' }}>Chart Analysis</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem', cursor: 'pointer' }}>
                  <input 
                    type="checkbox" 
                    checked={showSR} 
                    onChange={(e) => setShowSR(e.target.checked)} 
                    style={{ accentColor: 'var(--accent)' }}
                  />
                  Show Support / Resistance
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem', cursor: 'pointer' }}>
                  <input 
                    type="checkbox" 
                    checked={showPatterns} 
                    onChange={(e) => setShowPatterns(e.target.checked)} 
                    style={{ accentColor: 'var(--accent)' }}
                  />
                  Show Chart Patterns
                </label>
              </div>

              {showPatterns && indicators?.structure?.patterns?.length > 0 && (
                <div style={{ marginTop: '1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  <h4 style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Detected Patterns:</h4>
                  {indicators.structure.patterns.map((p, i) => (
                    <div key={i} style={{ fontSize: '0.85rem', display: 'flex', justifyContent: 'space-between' }}>
                      <span>{p.name}</span>
                      <span className={p.type === 'Bullish' ? 'text-success' : 'text-danger'}>{p.type}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
