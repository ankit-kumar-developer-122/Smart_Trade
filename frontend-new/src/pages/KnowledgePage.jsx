import React, { useState, useRef, useEffect } from 'react';
import { BrainCircuit, Send, Loader2, Sparkles, BookOpen, TrendingUp, Shield } from 'lucide-react';

const SUGGESTED_QUESTIONS = [
  { icon: <TrendingUp size={14}/>, q: 'How does MACD divergence indicate a trend reversal?' },
  { icon: <BookOpen size={14}/>, q: 'What are the key principles of risk management in trading?' },
  { icon: <Shield size={14}/>, q: 'Explain support and resistance levels with examples.' },
  { icon: <Sparkles size={14}/>, q: 'How should I use RSI in overbought/oversold conditions?' },
];

export default function KnowledgePage() {
  const [query, setQuery] = useState('');
  const [messages, setMessages] = useState([
    { role: 'ai', content: "Hello! I'm your **Smart_Trade+ AI Copilot**. I'm trained on technical analysis, market structure, trading psychology, and quantitative strategies.\n\nAsk me anything about trading — from indicator mechanics to risk management to advanced strategies." }
  ]);
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading]);

  const sendMessage = async (text) => {
    const msg = text || query.trim();
    if (!msg || loading) return;

    setMessages(prev => [...prev, { role: 'user', content: msg }]);
    setQuery('');
    setLoading(true);

    try {
      const res = await fetch('http://localhost:8000/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: msg })
      });
      const data = await res.json();
      setMessages(prev => [...prev, { role: 'ai', content: data.answer || 'No response generated.' }]);
    } catch {
      setMessages(prev => [...prev, { role: 'ai', content: 'Unable to reach the AI server. Please ensure the backend is running.' }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col animate-fade-in" style={{ height: 'calc(100vh - 3rem)', gap: '1.5rem' }}>
      <div className="page-header">
        <h1 className="page-title">Knowledge Brain</h1>
        <p className="page-subtitle">Your AI-powered trading education assistant</p>
      </div>

      <div className="card chat-container" style={{ padding: 0, overflow: 'hidden', flex: 1, height: 'auto' }}>
        
        {/* Messages */}
        <div className="chat-messages" ref={scrollRef}>
          {messages.map((msg, i) => (
            <div key={i} className={`chat-msg ${msg.role}`}>
              <div className={`chat-avatar ${msg.role}`}>
                {msg.role === 'ai' ? <BrainCircuit size={16} color="white" /> : <div style={{width:8,height:8,borderRadius:'50%',background:'var(--text-secondary)'}}/>}
              </div>
              <div className={`chat-bubble ${msg.role}`}>
                {msg.content}
              </div>
            </div>
          ))}

          {loading && (
            <div className="chat-msg ai">
              <div className="chat-avatar ai">
                <Loader2 size={16} color="white" className="animate-spin" style={{ animation: 'spin 1s linear infinite' }} />
              </div>
              <div className="chat-bubble ai" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', height: '42px' }}>
                <span style={{width:6,height:6,borderRadius:'50%',background:'var(--text-tertiary)', animation: 'fadeIn 0.5s ease alternate infinite'}}/>
                <span style={{width:6,height:6,borderRadius:'50%',background:'var(--text-tertiary)', animation: 'fadeIn 0.5s ease alternate infinite 0.15s'}}/>
                <span style={{width:6,height:6,borderRadius:'50%',background:'var(--text-tertiary)', animation: 'fadeIn 0.5s ease alternate infinite 0.3s'}}/>
              </div>
            </div>
          )}

          {/* Suggested Questions */}
          {messages.length <= 1 && !loading && (
            <div className="suggested-grid" style={{ marginTop: '1rem' }}>
              {SUGGESTED_QUESTIONS.map((sq, i) => (
                <button 
                  key={i} 
                  onClick={() => sendMessage(sq.q)}
                  className="btn btn-ghost" 
                  style={{ justifyContent: 'flex-start', padding: '0.85rem 1rem', textAlign: 'left', whiteSpace: 'normal', height: 'auto' }}
                >
                  <div style={{ color: 'var(--text-secondary)' }}>{sq.icon}</div>
                  <span style={{ fontSize: '0.8rem' }}>{sq.q}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Input Bar */}
        <div className="chat-input-bar">
          <input 
            type="text" 
            className="input" 
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
            placeholder="Ask about trading concepts, strategies, indicators..."
          />
          <button onClick={() => sendMessage()} disabled={loading || !query.trim()} className="btn btn-primary">
            <Send size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}
