import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Wallet,
  TrendingUp,
  TrendingDown,
  Target,
  Activity,
  Zap,
  Newspaper,
  ArrowUpRight,
  ArrowDownRight,
  ExternalLink,
  BarChart3,
} from 'lucide-react';

const MOCK_SIGNALS = [
  {
    symbol: 'AAPL',
    name: 'Apple Inc.',
    action: 'BUY',
    confidence: 85,
    summary:
      'Strong bullish momentum detected with increasing institutional accumulation and positive earnings revision trend.',
    meta: { entry: '$198.50', target: '$218.00', stop: '$191.20', rr: '2.7:1' },
    reasons: [
      'RSI breakout above 60 with volume confirmation',
      'Institutional ownership increased 3.2% this quarter',
      'AI revenue catalyst from upcoming product launch',
    ],
  },
  {
    symbol: 'NVDA',
    name: 'NVIDIA Corp.',
    action: 'BUY',
    confidence: 92,
    summary:
      'AI infrastructure demand continues to accelerate. Technical breakout above key resistance with record options flow.',
    meta: { entry: '$142.30', target: '$165.00', stop: '$134.50', rr: '2.9:1' },
    reasons: [
      'Data-center revenue grew 427% YoY',
      'Golden cross on daily chart with expanding Bollinger Bands',
      'Record call-option sweep activity from smart money',
    ],
  },
  {
    symbol: 'TSLA',
    name: 'Tesla Inc.',
    action: 'SELL',
    confidence: 74,
    summary:
      'Bearish divergence on multiple timeframes. Delivery numbers miss estimates with margin compression risk.',
    meta: { entry: '$254.80', target: '$228.00', stop: '$264.00', rr: '2.9:1' },
    reasons: [
      'Negative RSI divergence on weekly chart',
      'Price-cut pressure impacting gross margins',
      'Insider selling volume above 90th percentile',
    ],
  },
];

const MOCK_NEWS = [
  {
    title: 'Fed Signals Pause on Rate Hikes Through Q3',
    source: 'Reuters',
    time: '12m ago',
    impact: 'High',
    sentiment: 'positive',
  },
  {
    title: 'NVIDIA Surpasses $3T Market Cap Milestone',
    source: 'Bloomberg',
    time: '34m ago',
    impact: 'Medium',
    sentiment: 'positive',
  },
  {
    title: 'Oil Prices Drop 4% on Demand Concerns',
    source: 'CNBC',
    time: '1h ago',
    impact: 'High',
    sentiment: 'negative',
  },
  {
    title: 'US Jobs Report Beats Expectations at 272K',
    source: 'WSJ',
    time: '2h ago',
    impact: 'Medium',
    sentiment: 'neutral',
  },
];

const QUICK_ACTIONS = [
  { label: 'Live Trading', to: '/trading', icon: BarChart3 },
  { label: 'AI Signals', to: '/signals', icon: Zap },
  { label: 'Portfolio', to: '/portfolio', icon: Wallet },
  { label: 'News Feed', to: '/news', icon: Newspaper },
];

const sentimentColor = {
  positive: 'var(--color-success)',
  negative: 'var(--color-danger)',
  neutral: 'var(--color-accent)',
};

const impactBadgeStyle = {
  High: { background: 'rgba(239,68,68,0.15)', color: 'var(--color-danger)' },
  Medium: { background: 'rgba(99,102,241,0.15)', color: 'var(--color-accent)' },
  Low: { background: 'rgba(100,116,139,0.15)', color: 'var(--text-secondary)' },
};

export default function Dashboard() {
  const [portfolio, setPortfolio] = useState({
    balance: 0,
    totalPnl: 0,
    winRate: 0,
    openPositions: 0,
  });
  const [tradeSignals, setTradeSignals] = useState(MOCK_SIGNALS);
  const [newsItems, setNewsItems] = useState(MOCK_NEWS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const controller = new AbortController();

    async function fetchData() {
      try {
        setLoading(true);
        setError(null);
        
        // Fetch Portfolio
        const resPort = fetch('http://localhost:8000/api/trading/portfolio', { signal: controller.signal });
        // Fetch AI Recommendations
        const resSignals = fetch('http://localhost:8000/api/ai/recommendations', { signal: controller.signal });
        // Fetch News
        const resNews = fetch('http://localhost:8000/api/news/feed', { signal: controller.signal });
        
        const [portData, signalsData, newsData] = await Promise.all([
          resPort.then(r => r.json()).catch(() => null),
          resSignals.then(r => r.json()).catch(() => null),
          resNews.then(r => r.json()).catch(() => null)
        ]);

        if (portData) {
          setPortfolio({
            balance: portData.balance ?? 125430.67,
            totalPnl: portData.total_pnl ?? portData.totalPnl ?? 12843.52,
            winRate: portData.win_rate ?? portData.winRate ?? 68.4,
            openPositions: portData.open_positions ?? portData.openPositions ?? 5,
          });
        }
        
        if (signalsData && signalsData.recommendations) {
          const formattedSignals = signalsData.recommendations.map(s => ({
            symbol: s.symbol,
            name: s.name,
            action: s.action,
            confidence: s.confidence,
            summary: s.summary,
            meta: { 
              entry: s.entry ? `$${s.entry}` : '-', 
              target: s.takeProfit ? `$${s.takeProfit}` : '-', 
              stop: s.stopLoss ? `$${s.stopLoss}` : '-', 
              rr: s.riskReward || 'N/A' 
            },
            reasons: s.reasons || [],
          }));
          if (formattedSignals.length > 0) setTradeSignals(formattedSignals);
        }
        
        if (newsData && newsData.articles) {
          const formattedNews = newsData.articles.map(n => ({
            title: n.title,
            source: n.source || 'News',
            time: n.publishedAt ? new Date(n.publishedAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : 'Recent',
            impact: n.impact && n.impact.charAt(0).toUpperCase() + n.impact.slice(1).toLowerCase(),
            sentiment: n.sentiment ? n.sentiment.toLowerCase() : 'neutral',
          }));
          if (formattedNews.length > 0) setNewsItems(formattedNews.slice(0, 5));
        }
        
      } catch (err) {
        if (err.name !== 'AbortError') {
          console.warn('Dashboard fetch failed, using defaults:', err.message);
          setError(err.message);
        }
      } finally {
        setLoading(false);
      }
    }

    fetchData();
    return () => controller.abort();
  }, []);

  const pnlPositive = portfolio.totalPnl >= 0;
  const pnlPercent = portfolio.balance
    ? ((portfolio.totalPnl / (portfolio.balance - portfolio.totalPnl)) * 100).toFixed(1)
    : '0.0';

  const metrics = [
    {
      label: 'Portfolio Value',
      value: `$${portfolio.balance.toLocaleString('en-US', { minimumFractionDigits: 2 })}`,
      change: null,
      icon: Wallet,
      iconColor: 'var(--color-accent)',
    },
    {
      label: 'Total P&L',
      value: `${pnlPositive ? '+' : ''}$${portfolio.totalPnl.toLocaleString('en-US', { minimumFractionDigits: 2 })}`,
      change: `${pnlPositive ? '+' : ''}${pnlPercent}%`,
      icon: pnlPositive ? TrendingUp : TrendingDown,
      iconColor: pnlPositive ? 'var(--color-success)' : 'var(--color-danger)',
      changeClass: pnlPositive ? 'text-success' : 'text-danger',
    },
    {
      label: 'Win Rate',
      value: `${portfolio.winRate}%`,
      change: null,
      icon: Target,
      iconColor: 'var(--color-success)',
    },
    {
      label: 'Open Positions',
      value: portfolio.openPositions,
      change: null,
      icon: Activity,
      iconColor: 'var(--color-accent)',
    },
  ];

  return (
    <div className="fade-in" style={{ padding: '0' }}>
      {/* ── Metric Cards ── */}
      <div className="metrics-grid stagger">
        {metrics.map((m) => {
          const Icon = m.icon;
          return (
            <div className="metric-card" key={m.label}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span className="metric-label">{m.label}</span>
                <Icon size={20} color={m.iconColor} />
              </div>
              <div className="metric-value mono" style={{ color: m.iconColor !== 'var(--color-accent)' ? undefined : undefined }}>
                {loading ? '—' : m.value}
              </div>
              {m.change && (
                <span className={`metric-change ${m.changeClass}`}>
                  {pnlPositive ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
                  {m.change}
                </span>
              )}
            </div>
          );
        })}
      </div>

      {/* ── Main Content Grid ── */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '1.5rem', marginTop: '1.5rem' }}>
        {/* ── Left: AI Trade Signals ── */}
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">
              <Zap size={20} className="text-accent" />
              AI Trade Signals
            </h2>
            <Link to="/signals" className="btn-ghost" style={{ fontSize: '0.8rem', gap: '0.35rem' }}>
              View All <ExternalLink size={14} />
            </Link>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {tradeSignals.map((s) => {
              const isBuy = s.action === 'BUY';
              return (
                <div className="signal-card" key={s.symbol}>
                  <div className="signal-header">
                    <div>
                      <span className="mono" style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                        {s.symbol}
                      </span>
                      <span style={{ marginLeft: '0.5rem', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                        {s.name}
                      </span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <span className={isBuy ? 'badge-buy' : 'badge-sell'}>{s.action}</span>
                      <span
                        className="mono"
                        style={{
                          fontSize: '0.85rem',
                          color: isBuy ? 'var(--color-success)' : 'var(--color-danger)',
                          fontWeight: 600,
                        }}
                      >
                        {s.confidence}% confidence
                      </span>
                    </div>
                  </div>

                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', lineHeight: 1.6, margin: '0.75rem 0' }}>
                    {s.summary}
                  </p>

                  <div className="signal-meta">
                    {Object.entries(s.meta).map(([key, val]) => {
                      const labels = { entry: 'Entry', target: 'Target', stop: 'Stop', rr: 'R:R' };
                      return (
                        <div className="meta-item" key={key}>
                          <span className="meta-label">{labels[key]}</span>
                          <span className="meta-val mono">{val}</span>
                        </div>
                      );
                    })}
                  </div>

                  <ul style={{ margin: '0.75rem 0 0', paddingLeft: '1.15rem', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                    {s.reasons.map((r, i) => (
                      <li key={i} style={{ color: 'var(--text-secondary)', fontSize: '0.82rem', lineHeight: 1.55 }}>
                        {r}
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </div>

        {/* ── Right Column ── */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* Market News */}
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">
                <Newspaper size={20} className="text-accent" />
                Market News
              </h2>
              <Link to="/news" className="btn-ghost" style={{ fontSize: '0.8rem', gap: '0.35rem' }}>
                More <ExternalLink size={14} />
              </Link>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.15rem' }}>
              {newsItems.map((n, i) => (
                <div
                  key={i}
                  style={{
                    display: 'flex',
                    gap: '0.85rem',
                    padding: '0.85rem 0',
                    borderBottom: i < newsItems.length - 1 ? '1px solid var(--border-color)' : 'none',
                  }}
                >
                  <div
                    style={{
                      width: 3,
                      borderRadius: 3,
                      flexShrink: 0,
                      background: sentimentColor[n.sentiment],
                    }}
                  />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ fontSize: '0.875rem', fontWeight: 500, color: 'var(--text-primary)', lineHeight: 1.45, margin: 0 }}>
                      {n.title}
                    </p>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.4rem', flexWrap: 'wrap' }}>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>{n.source}</span>
                      <span style={{ fontSize: '0.65rem', color: 'var(--text-tertiary)' }}>•</span>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>{n.time}</span>
                      <span
                        style={{
                          fontSize: '0.65rem',
                          fontWeight: 600,
                          padding: '0.15rem 0.5rem',
                          borderRadius: '4px',
                          textTransform: 'uppercase',
                          letterSpacing: '0.04em',
                          ...(impactBadgeStyle[n.impact] || impactBadgeStyle.Low),
                        }}
                      >
                        {n.impact}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Quick Actions */}
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">
                <Zap size={20} className="text-accent" />
                Quick Actions
              </h2>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.65rem' }}>
              {QUICK_ACTIONS.map((a) => {
                const Icon = a.icon;
                return (
                  <Link to={a.to} className="btn-ghost" key={a.label} style={{ justifyContent: 'center', padding: '0.7rem', gap: '0.45rem' }}>
                    <Icon size={16} />
                    {a.label}
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
