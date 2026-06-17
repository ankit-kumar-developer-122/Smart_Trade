"""
Smart_Trade+ Technical Analysis Indicators Library
Calculates all technical indicators from pure pandas/numpy.
"""
import pandas as pd
import numpy as np
from typing import Dict, Any, List, Optional, Tuple


def calc_sma(series: pd.Series, period: int) -> pd.Series:
    return series.rolling(window=period).mean()


def calc_ema(series: pd.Series, period: int) -> pd.Series:
    return series.ewm(span=period, adjust=False).mean()


def calc_rsi(series: pd.Series, period: int = 14) -> pd.Series:
    delta = series.diff()
    gain = delta.where(delta > 0, 0.0)
    loss = -delta.where(delta < 0, 0.0)
    avg_gain = gain.ewm(com=period - 1, min_periods=period).mean()
    avg_loss = loss.ewm(com=period - 1, min_periods=period).mean()
    rs = avg_gain / avg_loss
    return 100 - (100 / (1 + rs))


def calc_macd(series: pd.Series, fast: int = 12, slow: int = 26, signal: int = 9) -> Dict[str, pd.Series]:
    ema_fast = calc_ema(series, fast)
    ema_slow = calc_ema(series, slow)
    macd_line = ema_fast - ema_slow
    signal_line = calc_ema(macd_line, signal)
    histogram = macd_line - signal_line
    return {"macd": macd_line, "signal": signal_line, "histogram": histogram}


def calc_bollinger_bands(series: pd.Series, period: int = 20, std_dev: float = 2.0) -> Dict[str, pd.Series]:
    middle = calc_sma(series, period)
    std = series.rolling(window=period).std()
    return {
        "upper": middle + (std * std_dev),
        "middle": middle,
        "lower": middle - (std * std_dev),
    }


def calc_atr(high: pd.Series, low: pd.Series, close: pd.Series, period: int = 14) -> pd.Series:
    tr1 = high - low
    tr2 = (high - close.shift(1)).abs()
    tr3 = (low - close.shift(1)).abs()
    tr = pd.concat([tr1, tr2, tr3], axis=1).max(axis=1)
    return tr.rolling(window=period).mean()


def calc_vwap(high: pd.Series, low: pd.Series, close: pd.Series, volume: pd.Series) -> pd.Series:
    typical_price = (high + low + close) / 3
    cum_tp_vol = (typical_price * volume).cumsum()
    cum_vol = volume.cumsum()
    return cum_tp_vol / cum_vol


def calc_obv(close: pd.Series, volume: pd.Series) -> pd.Series:
    direction = np.where(close > close.shift(1), 1, np.where(close < close.shift(1), -1, 0))
    return (volume * direction).cumsum()


def calc_stochastic_rsi(series: pd.Series, rsi_period: int = 14, stoch_period: int = 14, k_period: int = 3, d_period: int = 3) -> Dict[str, pd.Series]:
    rsi = calc_rsi(series, rsi_period)
    stoch_rsi = (rsi - rsi.rolling(stoch_period).min()) / (rsi.rolling(stoch_period).max() - rsi.rolling(stoch_period).min())
    k = stoch_rsi.rolling(window=k_period).mean() * 100
    d = k.rolling(window=d_period).mean()
    return {"k": k, "d": d}


def calc_supertrend(high: pd.Series, low: pd.Series, close: pd.Series, period: int = 10, multiplier: float = 3.0) -> Dict[str, pd.Series]:
    atr = calc_atr(high, low, close, period)
    hl2 = (high + low) / 2
    upper_band = hl2 + (multiplier * atr)
    lower_band = hl2 - (multiplier * atr)

    supertrend = pd.Series(index=close.index, dtype=float)
    direction = pd.Series(index=close.index, dtype=float)

    supertrend.iloc[0] = upper_band.iloc[0]
    direction.iloc[0] = 1

    for i in range(1, len(close)):
        if close.iloc[i] > upper_band.iloc[i - 1]:
            direction.iloc[i] = 1
        elif close.iloc[i] < lower_band.iloc[i - 1]:
            direction.iloc[i] = -1
        else:
            direction.iloc[i] = direction.iloc[i - 1]

        if direction.iloc[i] == 1:
            supertrend.iloc[i] = lower_band.iloc[i]
        else:
            supertrend.iloc[i] = upper_band.iloc[i]

    return {"supertrend": supertrend, "direction": direction}


def calc_volume_profile(close: pd.Series, volume: pd.Series, bins: int = 24) -> List[Dict[str, float]]:
    price_min = close.min()
    price_max = close.max()
    bin_size = (price_max - price_min) / bins

    profile = []
    for i in range(bins):
        low_edge = price_min + (i * bin_size)
        high_edge = low_edge + bin_size
        mask = (close >= low_edge) & (close < high_edge)
        vol = float(volume[mask].sum())
        profile.append({
            "price": float(low_edge + bin_size / 2),
            "volume": vol,
            "low": float(low_edge),
            "high": float(high_edge),
        })
    return profile


def find_support_resistance(high: pd.Series, low: pd.Series, close: pd.Series, window: int = 20, threshold: float = 0.02) -> Dict[str, List[float]]:
    supports = []
    resistances = []

    for i in range(window, len(close) - window):
        # Check for local minima (support)
        if low.iloc[i] == low.iloc[i - window:i + window + 1].min():
            level = float(low.iloc[i])
            if not any(abs(s - level) / level < threshold for s in supports):
                supports.append(level)

        # Check for local maxima (resistance)
        if high.iloc[i] == high.iloc[i - window:i + window + 1].max():
            level = float(high.iloc[i])
            if not any(abs(r - level) / level < threshold for r in resistances):
                resistances.append(level)

    supports.sort()
    resistances.sort()
    return {"support": supports[-5:] if len(supports) > 5 else supports,
            "resistance": resistances[-5:] if len(resistances) > 5 else resistances}


def detect_market_structure(high: pd.Series, low: pd.Series, close: pd.Series) -> List[Dict[str, Any]]:
    """Detect Break of Structure (BOS) and Change of Character (CHOCH)."""
    events = []
    swing_highs = []
    swing_lows = []
    window = 5

    for i in range(window, len(close) - window):
        if high.iloc[i] == high.iloc[i - window:i + window + 1].max():
            swing_highs.append({"index": i, "price": float(high.iloc[i])})
        if low.iloc[i] == low.iloc[i - window:i + window + 1].min():
            swing_lows.append({"index": i, "price": float(low.iloc[i])})

    # Detect BOS and CHOCH
    trend = "neutral"
    for i in range(1, min(len(swing_highs), len(swing_lows))):
        if len(swing_highs) > i and len(swing_highs) > i - 1:
            if swing_highs[i]["price"] > swing_highs[i - 1]["price"]:
                if trend == "bearish":
                    events.append({"type": "CHOCH", "direction": "bullish",
                                   "index": swing_highs[i]["index"],
                                   "price": swing_highs[i]["price"]})
                else:
                    events.append({"type": "BOS", "direction": "bullish",
                                   "index": swing_highs[i]["index"],
                                   "price": swing_highs[i]["price"]})
                trend = "bullish"

        if len(swing_lows) > i and len(swing_lows) > i - 1:
            if swing_lows[i]["price"] < swing_lows[i - 1]["price"]:
                if trend == "bullish":
                    events.append({"type": "CHOCH", "direction": "bearish",
                                   "index": swing_lows[i]["index"],
                                   "price": swing_lows[i]["price"]})
                else:
                    events.append({"type": "BOS", "direction": "bearish",
                                   "index": swing_lows[i]["index"],
                                   "price": swing_lows[i]["price"]})
                trend = "bearish"

    return events[-10:]  # Return last 10 events


def detect_chart_patterns(high: pd.Series, low: pd.Series, close: pd.Series) -> List[Dict[str, Any]]:
    """Mathematically detect basic chart patterns using local extrema."""
    patterns = []
    window = 5
    threshold = 0.015  # 1.5% difference tolerance for matching peaks/troughs
    
    swing_highs = []
    swing_lows = []

    for i in range(window, len(close) - window):
        if high.iloc[i] == high.iloc[i - window:i + window + 1].max():
            swing_highs.append({"index": i, "price": float(high.iloc[i])})
        if low.iloc[i] == low.iloc[i - window:i + window + 1].min():
            swing_lows.append({"index": i, "price": float(low.iloc[i])})

    # Double Top
    if len(swing_highs) >= 2:
        last_high = swing_highs[-1]["price"]
        prev_high = swing_highs[-2]["price"]
        if abs(last_high - prev_high) / last_high < threshold:
            patterns.append({"name": "Double Top", "type": "Bearish", "price": last_high})

    # Double Bottom
    if len(swing_lows) >= 2:
        last_low = swing_lows[-1]["price"]
        prev_low = swing_lows[-2]["price"]
        if abs(last_low - prev_low) / last_low < threshold:
            patterns.append({"name": "Double Bottom", "type": "Bullish", "price": last_low})

    # Head & Shoulders (Bearish)
    if len(swing_highs) >= 3:
        h1 = swing_highs[-3]["price"]
        h2 = swing_highs[-2]["price"]  # Head
        h3 = swing_highs[-1]["price"]
        if h2 > h1 and h2 > h3 and abs(h1 - h3) / h1 < threshold:
            patterns.append({"name": "Head & Shoulders", "type": "Bearish", "price": h2})

    return patterns

def calculate_all_indicators(df: pd.DataFrame) -> Dict[str, Any]:
    """Calculate all indicators for a given OHLCV DataFrame."""
    close = df["Close"]
    high = df["High"]
    low = df["Low"]
    volume = df["Volume"]

    # Trend
    sma_20 = calc_sma(close, 20)
    sma_50 = calc_sma(close, 50)
    sma_200 = calc_sma(close, 200)
    ema_9 = calc_ema(close, 9)
    ema_21 = calc_ema(close, 21)
    vwap = calc_vwap(high, low, close, volume)
    supertrend = calc_supertrend(high, low, close)

    # Momentum
    rsi = calc_rsi(close)
    macd = calc_macd(close)
    stoch_rsi = calc_stochastic_rsi(close)

    # Volatility
    atr = calc_atr(high, low, close)
    bb = calc_bollinger_bands(close)

    # Volume
    obv = calc_obv(close, volume)
    vol_profile = calc_volume_profile(close, volume)

    # Structure
    sr = find_support_resistance(high, low, close)
    structure = detect_market_structure(high, low, close)
    try:
        from app.market.ml_patterns import detect_ml_patterns
        patterns = detect_ml_patterns(close)
    except Exception as e:
        print(f"Error loading ML patterns: {e}")
        patterns = detect_chart_patterns(high, low, close)

    def safe_list(s: pd.Series) -> list:
        return [None if pd.isna(v) else round(float(v), 4) for v in s]

    return {
        "trend": {
            "sma_20": safe_list(sma_20),
            "sma_50": safe_list(sma_50),
            "sma_200": safe_list(sma_200),
            "ema_9": safe_list(ema_9),
            "ema_21": safe_list(ema_21),
            "vwap": safe_list(vwap),
            "supertrend": safe_list(supertrend["supertrend"]),
            "supertrend_direction": safe_list(supertrend["direction"]),
        },
        "momentum": {
            "rsi": safe_list(rsi),
            "macd": safe_list(macd["macd"]),
            "macd_signal": safe_list(macd["signal"]),
            "macd_histogram": safe_list(macd["histogram"]),
            "stoch_rsi_k": safe_list(stoch_rsi["k"]),
            "stoch_rsi_d": safe_list(stoch_rsi["d"]),
        },
        "volatility": {
            "atr": safe_list(atr),
            "bb_upper": safe_list(bb["upper"]),
            "bb_middle": safe_list(bb["middle"]),
            "bb_lower": safe_list(bb["lower"]),
        },
        "volume": {
            "obv": safe_list(obv),
            "volume_profile": vol_profile,
        },
        "structure": {
            "support_resistance": sr,
            "market_structure": structure,
            "patterns": patterns,
        },
    }
