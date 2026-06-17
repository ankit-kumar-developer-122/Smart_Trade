"""
Smart_Trade+ Market Data Service
Fetches and caches market data from yfinance and Alpha Vantage.
"""
import yfinance as yf
import pandas as pd
from datetime import datetime, timedelta
from typing import Dict, Any, List, Optional
from cachetools import TTLCache
from app.core.config import get_settings
from app.market.indicators import calculate_all_indicators
import httpx
import json

# Cache market data for 60 seconds
_price_cache = TTLCache(maxsize=500, ttl=60)
_candle_cache = TTLCache(maxsize=200, ttl=300)

# Popular symbols for both markets
POPULAR_US = ["AAPL", "MSFT", "GOOGL", "AMZN", "NVDA", "TSLA", "META", "JPM", "V", "JNJ"]
POPULAR_INDIA = ["RELIANCE.NS", "TCS.NS", "INFY.NS", "HDFCBANK.NS", "ICICIBANK.NS",
                 "HINDUNILVR.NS", "SBIN.NS", "BHARTIARTL.NS", "ITC.NS", "KOTAKBANK.NS"]

MARKET_INDICES = {
    "US": [
        {"symbol": "^GSPC", "name": "S&P 500"},
        {"symbol": "^DJI", "name": "Dow Jones"},
        {"symbol": "^IXIC", "name": "NASDAQ"},
        {"symbol": "^RUT", "name": "Russell 2000"},
    ],
    "India": [
        {"symbol": "^NSEI", "name": "Nifty 50"},
        {"symbol": "^BSESN", "name": "Sensex"},
        {"symbol": "^NSEBANK", "name": "Bank Nifty"},
        {"symbol": "NIFTYMIDCAP150.NS", "name": "Nifty Midcap"},
    ],
}


async def search_symbols(query: str) -> List[Dict[str, str]]:
    """Search for stock/crypto symbols."""
    try:
        results = []
        ticker = yf.Ticker(query.upper())
        info = ticker.info
        if info and info.get("shortName"):
            results.append({
                "symbol": query.upper(),
                "name": info.get("shortName", ""),
                "type": info.get("quoteType", "EQUITY"),
                "exchange": info.get("exchange", ""),
            })

        # Also try with .NS suffix for Indian stocks
        ticker_ns = yf.Ticker(f"{query.upper()}.NS")
        info_ns = ticker_ns.info
        if info_ns and info_ns.get("shortName"):
            results.append({
                "symbol": f"{query.upper()}.NS",
                "name": info_ns.get("shortName", ""),
                "type": info_ns.get("quoteType", "EQUITY"),
                "exchange": info_ns.get("exchange", "NSE"),
            })
        return results
    except Exception:
        return [{"symbol": query.upper(), "name": query.upper(), "type": "EQUITY", "exchange": ""}]


async def get_quote(symbol: str) -> Dict[str, Any]:
    """Get current quote for a symbol."""
    cache_key = f"quote_{symbol}"
    if cache_key in _price_cache:
        return _price_cache[cache_key]

    try:
        ticker = yf.Ticker(symbol)
        info = ticker.info
        hist = ticker.history(period="5d").dropna(subset=["Close"])

        if hist.empty:
            return {"error": f"No data for {symbol}"}

        current = float(hist["Close"].iloc[-1])
        prev = float(hist["Close"].iloc[-2]) if len(hist) > 1 else current
        change = current - prev
        change_pct = (change / prev * 100) if prev != 0 else 0

        quote = {
            "symbol": symbol,
            "name": info.get("shortName", symbol),
            "price": round(current, 2),
            "change": round(change, 2),
            "changePercent": round(change_pct, 2),
            "high": round(float(hist["High"].iloc[-1]), 2),
            "low": round(float(hist["Low"].iloc[-1]), 2),
            "open": round(float(hist["Open"].iloc[-1]), 2),
            "volume": int(hist["Volume"].iloc[-1]),
            "marketCap": info.get("marketCap", 0),
            "pe": info.get("trailingPE", None),
            "sector": info.get("sector", ""),
            "industry": info.get("industry", ""),
            "currency": info.get("currency", "USD"),
        }
        _price_cache[cache_key] = quote
        return quote
    except Exception as e:
        return {"symbol": symbol, "error": str(e), "price": 0, "change": 0, "changePercent": 0}


async def get_candles(symbol: str, interval: str = "1d", period: str = "6mo") -> Dict[str, Any]:
    """Get OHLCV candlestick data."""
    cache_key = f"candle_{symbol}_{interval}_{period}"
    if cache_key in _candle_cache:
        return _candle_cache[cache_key]

    try:
        ticker = yf.Ticker(symbol)
        df = ticker.history(period=period, interval=interval).dropna(subset=["Close"])

        if df.empty:
            return {"symbol": symbol, "candles": [], "error": "No data"}

        candles = []
        for idx, row in df.iterrows():
            ts = int(idx.timestamp()) if hasattr(idx, 'timestamp') else 0
            candles.append({
                "time": ts,
                "open": round(float(row["Open"]), 2),
                "high": round(float(row["High"]), 2),
                "low": round(float(row["Low"]), 2),
                "close": round(float(row["Close"]), 2),
                "volume": int(row["Volume"]),
            })

        result = {"symbol": symbol, "interval": interval, "candles": candles}
        _candle_cache[cache_key] = result
        return result
    except Exception as e:
        return {"symbol": symbol, "candles": [], "error": str(e)}


async def get_indicators(symbol: str, interval: str = "1d", period: str = "1y") -> Dict[str, Any]:
    """Calculate all technical indicators for a symbol."""
    try:
        ticker = yf.Ticker(symbol)
        df = ticker.history(period=period, interval=interval).dropna(subset=["Close"])

        if df.empty:
            return {"symbol": symbol, "error": "No data"}

        indicators = calculate_all_indicators(df)
        indicators["symbol"] = symbol
        indicators["interval"] = interval

        # Add latest values summary
        close = df["Close"]
        from app.market.indicators import calc_rsi, calc_macd, calc_ema, calc_sma, calc_atr

        rsi_val = calc_rsi(close).iloc[-1]
        macd_data = calc_macd(close)
        ema9 = calc_ema(close, 9).iloc[-1]
        sma20 = calc_sma(close, 20).iloc[-1]
        sma50 = calc_sma(close, 50).iloc[-1]
        atr_val = calc_atr(df["High"], df["Low"], close).iloc[-1]

        indicators["summary"] = {
            "price": round(float(close.iloc[-1]), 2),
            "rsi": round(float(rsi_val), 2) if not pd.isna(rsi_val) else None,
            "macd": round(float(macd_data["macd"].iloc[-1]), 4) if not pd.isna(macd_data["macd"].iloc[-1]) else None,
            "macd_signal": round(float(macd_data["signal"].iloc[-1]), 4) if not pd.isna(macd_data["signal"].iloc[-1]) else None,
            "ema9": round(float(ema9), 2) if not pd.isna(ema9) else None,
            "sma20": round(float(sma20), 2) if not pd.isna(sma20) else None,
            "sma50": round(float(sma50), 2) if not pd.isna(sma50) else None,
            "atr": round(float(atr_val), 2) if not pd.isna(atr_val) else None,
            "trend": "Bullish" if (not pd.isna(ema9) and not pd.isna(sma20) and ema9 > sma20) else "Bearish",
        }

        return indicators
    except Exception as e:
        return {"symbol": symbol, "error": str(e)}


async def get_market_overview() -> Dict[str, Any]:
    """Get market overview with indices and top movers."""
    indices_data = {}

    for market, index_list in MARKET_INDICES.items():
        indices_data[market] = []
        for idx_info in index_list:
            quote = await get_quote(idx_info["symbol"])
            quote["name"] = idx_info["name"]
            indices_data[market].append(quote)

    # Get top movers from popular stocks
    movers = {"gainers": [], "losers": []}
    all_popular = POPULAR_US[:5] + POPULAR_INDIA[:5]

    for symbol in all_popular:
        quote = await get_quote(symbol)
        if "error" not in quote or quote.get("price", 0) > 0:
            if quote.get("changePercent", 0) > 0:
                movers["gainers"].append(quote)
            else:
                movers["losers"].append(quote)

    movers["gainers"].sort(key=lambda x: x.get("changePercent", 0), reverse=True)
    movers["losers"].sort(key=lambda x: x.get("changePercent", 0))

    return {"indices": indices_data, "movers": movers}
