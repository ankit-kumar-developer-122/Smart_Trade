"""
Smart_Trade+ AI Decision Engine
Combines technical analysis, market structure, and news sentiment
using Google Gemini to generate trading recommendations.
"""
from google import genai
from app.core.config import get_settings
from typing import Dict, Any, List, Optional
from cachetools import TTLCache
import json

_ai_cache = TTLCache(maxsize=100, ttl=600)  # Cache AI results for 10 min


def _get_client():
    settings = get_settings()
    return genai.Client(api_key=settings.gemini_api_key)


async def analyze_trade(symbol: str, indicators: Dict, quote: Dict, news_sentiment: Optional[Dict] = None) -> Dict[str, Any]:
    """Generate AI trade analysis combining all signals."""
    cache_key = f"analysis_{symbol}"
    if cache_key in _ai_cache:
        return _ai_cache[cache_key]

    try:
        client = _get_client()
        summary = indicators.get("summary", {})
        structure = indicators.get("structure", {})

        prompt = f"""You are an expert quantitative trading analyst. Analyze the following market data for {symbol} and provide a clear trading recommendation.

## Current Market Data
- Price: {quote.get('price', 'N/A')}
- Change: {quote.get('change', 'N/A')} ({quote.get('changePercent', 'N/A')}%)
- Volume: {quote.get('volume', 'N/A')}
- Sector: {quote.get('sector', 'N/A')}

## Technical Indicators Summary
- RSI (14): {summary.get('rsi', 'N/A')}
- MACD: {summary.get('macd', 'N/A')} | Signal: {summary.get('macd_signal', 'N/A')}
- EMA 9: {summary.get('ema9', 'N/A')}
- SMA 20: {summary.get('sma20', 'N/A')}
- SMA 50: {summary.get('sma50', 'N/A')}
- ATR: {summary.get('atr', 'N/A')}
- Trend: {summary.get('trend', 'N/A')}

## Market Structure
- Support Levels: {structure.get('support_resistance', {}).get('support', [])}
- Resistance Levels: {structure.get('support_resistance', {}).get('resistance', [])}
- Recent Structure Events: {json.dumps(structure.get('market_structure', [])[:3])}

## News Sentiment
{json.dumps(news_sentiment) if news_sentiment else 'No news data available'}

## Instructions
Provide your analysis in the following JSON format ONLY (no other text):
{{
    "action": "BUY" or "SELL" or "WAIT",
    "confidence": <number 0-100>,
    "entry": <suggested entry price>,
    "stopLoss": <stop loss price>,
    "takeProfit": <take profit price>,
    "riskReward": "<ratio like 1:2.5>",
    "reasons": ["reason1", "reason2", "reason3", "reason4"],
    "timeframe": "<recommended holding period>",
    "riskLevel": "LOW" or "MEDIUM" or "HIGH",
    "summary": "<2-3 sentence summary of the analysis>"
}}
"""
        response = client.models.generate_content(
            model="gemini-1.5-flash",
            contents=prompt,
        )

        text = response.text.strip()
        # Extract JSON from response
        if "```json" in text:
            text = text.split("```json")[1].split("```")[0].strip()
        elif "```" in text:
            text = text.split("```")[1].split("```")[0].strip()

        analysis = json.loads(text)
        analysis["symbol"] = symbol
        analysis["price"] = quote.get("price", 0)
        analysis["name"] = quote.get("name", symbol)

        _ai_cache[cache_key] = analysis
        return analysis

    except Exception as e:
        # Return a safe fallback
        return {
            "symbol": symbol,
            "name": quote.get("name", symbol),
            "price": quote.get("price", 0),
            "action": "WAIT",
            "confidence": 50,
            "entry": quote.get("price", 0),
            "stopLoss": 0,
            "takeProfit": 0,
            "riskReward": "N/A",
            "reasons": [f"AI analysis temporarily unavailable: {str(e)[:100]}"],
            "timeframe": "N/A",
            "riskLevel": "MEDIUM",
            "summary": "Unable to generate AI analysis at this time. Please try again.",
            "error": str(e)[:200],
        }


async def chat_knowledge(question: str, context: Optional[str] = None) -> Dict[str, Any]:
    """Answer trading knowledge questions using Gemini."""
    try:
        client = _get_client()
        prompt = f"""You are a world-class trading education assistant with deep knowledge of:
- Technical analysis (indicators, chart patterns, market structure)
- Fundamental analysis (financial statements, valuations)
- Trading psychology and risk management
- Quantitative trading strategies
- Market microstructure
- Options and derivatives

{f'Context: {context}' if context else ''}

User question: {question}

Provide a comprehensive, educational answer. Include practical examples where relevant.
Use clear formatting with sections and bullet points.
If discussing indicators or strategies, explain the logic behind them.
"""
        response = client.models.generate_content(
            model="gemini-1.5-flash",
            contents=prompt,
        )
        return {
            "answer": response.text,
            "question": question,
            "sources": ["Trading Knowledge Base", "Market Analysis Research"],
        }
    except Exception as e:
        return {
            "answer": f"I'm unable to process your question right now. Error: {str(e)[:100]}",
            "question": question,
            "error": str(e)[:200],
        }


async def get_recommendations(symbols: List[str]) -> List[Dict[str, Any]]:
    """Get AI recommendations for multiple symbols."""
    from app.market.service import get_quote, get_indicators

    recommendations = []
    for symbol in symbols[:5]:  # Limit to 5 to avoid rate limits
        try:
            quote = await get_quote(symbol)
            indicators = await get_indicators(symbol)
            analysis = await analyze_trade(symbol, indicators, quote)
            recommendations.append(analysis)
        except Exception as e:
            recommendations.append({
                "symbol": symbol,
                "action": "WAIT",
                "confidence": 0,
                "error": str(e)[:100],
            })

    return recommendations
