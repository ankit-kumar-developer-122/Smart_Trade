"""
Smart_Trade+ AI Router
API endpoints for AI analysis, recommendations, and knowledge brain.
"""
from fastapi import APIRouter, Query, Body
from typing import List, Optional
from app.ai import service

router = APIRouter(prefix="/api/ai", tags=["AI Engine"])


@router.get("/analyze/{symbol}")
async def analyze(
    symbol: str,
    interval: str = Query("1d", description="Candle interval"),
    period: str = Query("1y", description="Data period"),
):
    """Get full AI analysis for a symbol."""
    from app.market.service import get_quote, get_indicators
    from app.news.service import get_sentiment

    quote = await get_quote(symbol)
    indicators = await get_indicators(symbol, interval, period)
    sentiment = await get_sentiment(symbol)
    return await service.analyze_trade(symbol, indicators, quote, sentiment)


@router.post("/chat")
async def chat(body: dict = Body(...)):
    """Chat with the trading knowledge brain."""
    question = body.get("question", "")
    context = body.get("context", None)
    return await service.chat_knowledge(question, context)


@router.get("/recommendations")
async def recommendations(
    symbols: str = Query("AAPL,MSFT,GOOGL,RELIANCE.NS,TCS.NS",
                         description="Comma-separated symbols")
):
    """Get AI recommendations for multiple symbols."""
    symbol_list = [s.strip() for s in symbols.split(",")]
    return {"recommendations": await service.get_recommendations(symbol_list)}
