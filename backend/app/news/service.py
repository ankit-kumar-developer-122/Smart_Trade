"""
Smart_Trade+ News Intelligence Service
Fetches and analyzes financial news using NewsAPI and Gemini AI.
"""
import httpx
from typing import Dict, Any, List, Optional
from cachetools import TTLCache
from app.core.config import get_settings
from datetime import datetime, timedelta
import json

_news_cache = TTLCache(maxsize=100, ttl=900)  # 15 min cache


async def fetch_news(query: str = "stock market", page_size: int = 20) -> List[Dict[str, Any]]:
    """Fetch news articles from NewsAPI."""
    cache_key = f"news_{query}_{page_size}"
    if cache_key in _news_cache:
        return _news_cache[cache_key]

    settings = get_settings()
    try:
        async with httpx.AsyncClient() as client:
            response = await client.get(
                "https://newsapi.org/v2/everything",
                params={
                    "q": query,
                    "language": "en",
                    "sortBy": "publishedAt",
                    "pageSize": page_size,
                    "apiKey": settings.news_api_key,
                },
                timeout=10,
            )
            data = response.json()
            articles = data.get("articles", [])

            processed = []
            for article in articles:
                processed.append({
                    "title": article.get("title", ""),
                    "description": article.get("description", ""),
                    "url": article.get("url", ""),
                    "source": article.get("source", {}).get("name", ""),
                    "publishedAt": article.get("publishedAt", ""),
                    "image": article.get("urlToImage", ""),
                    "sentiment": None,  # Will be filled by AI
                    "impact": None,
                })
            _news_cache[cache_key] = processed
            return processed
    except Exception as e:
        return _get_mock_news()


async def analyze_news_sentiment(articles: List[Dict]) -> List[Dict[str, Any]]:
    """Analyze sentiment of news articles using Gemini."""
    try:
        from google import genai
        settings = get_settings()
        client = genai.Client(api_key=settings.gemini_api_key)

        # Batch analyze top 5 articles
        titles = [a["title"] for a in articles[:5] if a.get("title")]
        if not titles:
            return articles

        prompt = f"""Analyze the sentiment and market impact of these financial news headlines.
For each headline, provide: sentiment (positive/negative/neutral), impact (high/medium/low), and affected sectors.

Headlines:
{json.dumps(titles, indent=2)}

Respond in JSON array format ONLY:
[{{"index": 0, "sentiment": "positive", "impact": "high", "sectors": ["tech"], "score": 0.8}}]
"""
        response = client.models.generate_content(
            model="gemini-1.5-flash",
            contents=prompt,
        )

        text = response.text.strip()
        if "```json" in text:
            text = text.split("```json")[1].split("```")[0].strip()
        elif "```" in text:
            text = text.split("```")[1].split("```")[0].strip()

        sentiments = json.loads(text)
        for s in sentiments:
            idx = s.get("index", 0)
            if idx < len(articles):
                articles[idx]["sentiment"] = s.get("sentiment", "neutral")
                articles[idx]["impact"] = s.get("impact", "medium")
                articles[idx]["sectors"] = s.get("sectors", [])
                articles[idx]["sentimentScore"] = s.get("score", 0.5)

    except Exception:
        # Assign basic sentiments based on keywords
        for article in articles:
            title = (article.get("title", "") or "").lower()
            if any(w in title for w in ["surge", "rally", "gain", "rise", "bull", "record", "growth"]):
                article["sentiment"] = "positive"
                article["impact"] = "medium"
                article["sentimentScore"] = 0.7
            elif any(w in title for w in ["crash", "fall", "drop", "bear", "loss", "decline", "fear"]):
                article["sentiment"] = "negative"
                article["impact"] = "medium"
                article["sentimentScore"] = 0.3
            else:
                article["sentiment"] = "neutral"
                article["impact"] = "low"
                article["sentimentScore"] = 0.5

    return articles


async def get_news_feed(category: str = "general") -> List[Dict[str, Any]]:
    """Get curated news feed with sentiment analysis."""
    queries = {
        "general": "stock market finance trading",
        "crypto": "cryptocurrency bitcoin ethereum",
        "india": "Indian stock market NSE BSE Nifty Sensex",
        "us": "Wall Street NYSE NASDAQ S&P 500",
        "earnings": "earnings report quarterly results",
    }
    query = queries.get(category, queries["general"])
    articles = await fetch_news(query)
    articles = await analyze_news_sentiment(articles)
    return articles


async def get_sentiment(symbol: str) -> Optional[Dict[str, Any]]:
    """Get aggregated sentiment for a specific symbol."""
    try:
        articles = await fetch_news(symbol, page_size=5)
        if not articles:
            return {"symbol": symbol, "sentiment": "neutral", "score": 0.5, "articles": 0}

        articles = await analyze_news_sentiment(articles)
        scores = [a.get("sentimentScore", 0.5) for a in articles if a.get("sentimentScore")]
        avg_score = sum(scores) / len(scores) if scores else 0.5

        sentiment = "positive" if avg_score > 0.6 else "negative" if avg_score < 0.4 else "neutral"

        return {
            "symbol": symbol,
            "sentiment": sentiment,
            "score": round(avg_score, 2),
            "articles": len(articles),
            "recentHeadlines": [a.get("title", "") for a in articles[:3]],
        }
    except Exception:
        return {"symbol": symbol, "sentiment": "neutral", "score": 0.5, "articles": 0}


def _get_mock_news() -> List[Dict[str, Any]]:
    """Fallback mock news data."""
    return [
        {
            "title": "Tech Stocks Rally as AI Investments Surge",
            "description": "Major tech companies see significant gains as artificial intelligence spending accelerates.",
            "url": "#", "source": "Financial Times", "publishedAt": datetime.now().isoformat(),
            "image": "", "sentiment": "positive", "impact": "high", "sentimentScore": 0.85,
        },
        {
            "title": "Federal Reserve Holds Interest Rates Steady",
            "description": "The Fed maintains current rates, signaling caution amid mixed economic data.",
            "url": "#", "source": "Reuters", "publishedAt": datetime.now().isoformat(),
            "image": "", "sentiment": "neutral", "impact": "high", "sentimentScore": 0.5,
        },
        {
            "title": "Nifty 50 Hits New All-Time High on FII Inflows",
            "description": "Indian markets surge as foreign institutional investors increase positions.",
            "url": "#", "source": "Economic Times", "publishedAt": datetime.now().isoformat(),
            "image": "", "sentiment": "positive", "impact": "high", "sentimentScore": 0.8,
        },
        {
            "title": "Crude Oil Prices Drop Amid Global Demand Concerns",
            "description": "Brent crude falls below $75 as economic slowdown fears persist.",
            "url": "#", "source": "Bloomberg", "publishedAt": datetime.now().isoformat(),
            "image": "", "sentiment": "negative", "impact": "medium", "sentimentScore": 0.3,
        },
        {
            "title": "Cryptocurrency Market Sees Mixed Signals",
            "description": "Bitcoin consolidates near key support while altcoins show divergent patterns.",
            "url": "#", "source": "CoinDesk", "publishedAt": datetime.now().isoformat(),
            "image": "", "sentiment": "neutral", "impact": "medium", "sentimentScore": 0.5,
        },
    ]
