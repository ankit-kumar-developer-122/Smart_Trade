"""
Smart_Trade+ Market Data Router
REST API endpoints for market data and technical analysis.
"""
from fastapi import APIRouter, Query
from typing import Optional
from app.market import service

router = APIRouter(prefix="/api/market", tags=["Market Data"])


@router.get("/search")
async def search(q: str = Query(..., description="Search query")):
    """Search for symbols."""
    results = await service.search_symbols(q)
    return {"results": results}


@router.get("/quote/{symbol}")
async def quote(symbol: str):
    """Get current quote for a symbol."""
    return await service.get_quote(symbol)


@router.get("/candles/{symbol}")
async def candles(
    symbol: str,
    interval: str = Query("1d", description="Candle interval (1m, 5m, 15m, 1h, 1d)"),
    period: str = Query("6mo", description="Data period (1d, 5d, 1mo, 3mo, 6mo, 1y, 5y)"),
):
    """Get OHLCV candlestick data."""
    return await service.get_candles(symbol, interval, period)


@router.get("/indicators/{symbol}")
async def indicators(
    symbol: str,
    interval: str = Query("1d", description="Candle interval"),
    period: str = Query("1y", description="Data period"),
):
    """Get technical indicators for a symbol."""
    return await service.get_indicators(symbol, interval, period)


@router.get("/overview")
async def overview():
    """Get market overview with indices and top movers."""
    return await service.get_market_overview()


@router.get("/popular")
async def popular(market: str = Query("all", description="Market: us, india, all")):
    """Get popular symbols for watchlist."""
    from app.market.service import POPULAR_US, POPULAR_INDIA
    if market == "us":
        symbols = POPULAR_US
    elif market == "india":
        symbols = POPULAR_INDIA
    else:
        symbols = POPULAR_US + POPULAR_INDIA

    quotes = []
    for symbol in symbols:
        q = await service.get_quote(symbol)
        quotes.append(q)
    return {"symbols": quotes}
