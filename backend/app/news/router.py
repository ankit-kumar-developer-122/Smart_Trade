"""
Smart_Trade+ News Router
API endpoints for financial news and sentiment.
"""
from fastapi import APIRouter, Query
from app.news import service

router = APIRouter(prefix="/api/news", tags=["News Intelligence"])


@router.get("/feed")
async def feed(category: str = Query("general", description="News category")):
    """Get news feed with AI sentiment analysis."""
    articles = await service.get_news_feed(category)
    return {"articles": articles, "category": category}


@router.get("/sentiment/{symbol}")
async def sentiment(symbol: str):
    """Get aggregated news sentiment for a symbol."""
    return await service.get_sentiment(symbol)
