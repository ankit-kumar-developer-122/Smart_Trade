import React, { useState, useEffect } from 'react';
import { TrendingUp, TrendingDown, Minus, ExternalLink } from 'lucide-react';

export default function NewsPage() {
  const [news, setNews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState('all');

  const categories = [
    { id: 'all', label: 'All Markets' },
    { id: 'us', label: 'US Markets' },
    { id: 'india', label: 'Indian Markets' },
    { id: 'crypto', label: 'Crypto' },
    { id: 'earnings', label: 'Earnings' }
  ];

  useEffect(() => {
    setLoading(true);
    fetch(`http://localhost:8000/api/news/feed?category=${category}`)
      .then(res => res.json())
      .then(data => {
        setNews(data.articles || []);
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setLoading(false);
      });
  }, [category]);

  const getSentimentIcon = (sentiment) => {
    if (sentiment === 'POSITIVE') return <TrendingUp size={14} />;
    if (sentiment === 'NEGATIVE') return <TrendingDown size={14} />;
    return <Minus size={14} />;
  };

  const getSentimentClass = (sentiment) => {
    if (sentiment === 'POSITIVE') return 'badge-success';
    if (sentiment === 'NEGATIVE') return 'badge-danger';
    return 'badge-neutral';
  };

  return (
    <div className="flex flex-col gap-6 animate-fade-in stagger">
      <div className="page-header">
        <h1 className="page-title">News Intelligence</h1>
        <p className="page-subtitle">Real-time financial news with AI sentiment analysis</p>
      </div>

      <div style={{ display: 'flex', gap: '0.75rem', overflowX: 'auto', paddingBottom: '0.5rem' }}>
        {categories.map(c => (
          <button
            key={c.id}
            onClick={() => setCategory(c.id)}
            className={`btn ${category === c.id ? 'btn-primary' : 'btn-ghost'}`}
            style={{ padding: '0.5rem 1rem', borderRadius: '100px' }}
          >
            {c.label}
          </button>
        ))}
      </div>

      <div className="news-grid">
        {loading ? (
          Array(6).fill(0).map((_, i) => (
            <div key={i} className="news-card skeleton" style={{ height: '200px' }}></div>
          ))
        ) : news.length === 0 ? (
          <div style={{ gridColumn: '1 / -1', padding: '3rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
            No news found for this category.
          </div>
        ) : (
          news.map((item, i) => (
            <a key={i} href={item.url} target="_blank" rel="noopener noreferrer" className="news-card" style={{ position: 'relative', overflow: 'hidden' }}>
              <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: '4px', background: item.sentiment === 'POSITIVE' ? 'var(--success)' : item.sentiment === 'NEGATIVE' ? 'var(--danger)' : 'var(--text-muted)' }}></div>
              
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className={`badge ${getSentimentClass(item.sentiment)}`}>
                  {getSentimentIcon(item.sentiment)} {item.sentiment}
                </span>
                {item.impact && (
                  <span className={`badge ${item.impact === 'HIGH' ? 'badge-impact-high' : 'badge-impact-medium'}`}>
                    {item.impact} IMPACT
                  </span>
                )}
              </div>
              
              <h3 className="news-title">{item.title}</h3>
              <p className="news-desc">{item.summary}</p>
              
              <div className="news-footer">
                <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{item.source}</span>
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                  {new Date(item.published_at).toLocaleDateString()} <ExternalLink size={12} />
                </span>
              </div>
            </a>
          ))
        )}
      </div>
    </div>
  );
}
