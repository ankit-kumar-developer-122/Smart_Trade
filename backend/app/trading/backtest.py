"""
Smart_Trade+ Backtesting Engine
Run strategies against historical data.
"""
import pandas as pd
import numpy as np
from typing import Dict, Any, List, Optional
from app.market.indicators import calc_rsi, calc_macd, calc_ema, calc_sma, calc_bollinger_bands, calc_supertrend


STRATEGIES = {
    "rsi_oversold": {
        "name": "RSI Oversold/Overbought",
        "description": "Buy when RSI < 30, Sell when RSI > 70",
    },
    "macd_crossover": {
        "name": "MACD Crossover",
        "description": "Buy on MACD bullish crossover, Sell on bearish crossover",
    },
    "ema_crossover": {
        "name": "EMA 9/21 Crossover",
        "description": "Buy when EMA 9 crosses above EMA 21, Sell on cross below",
    },
    "bollinger_bounce": {
        "name": "Bollinger Band Bounce",
        "description": "Buy at lower band, Sell at upper band",
    },
    "supertrend": {
        "name": "SuperTrend",
        "description": "Follow SuperTrend direction changes",
    },
}


async def run_backtest(
    symbol: str,
    strategy: str,
    period: str = "1y",
    interval: str = "1d",
    initial_capital: float = 100000.0,
    position_size_pct: float = 100.0,
) -> Dict[str, Any]:
    """Run a backtest for a given strategy."""
    import yfinance as yf

    try:
        ticker = yf.Ticker(symbol)
        df = ticker.history(period=period, interval=interval).dropna(subset=["Close"])

        if df.empty or len(df) < 50:
            return {"error": f"Insufficient data for {symbol}"}

        close = df["Close"]
        high = df["High"]
        low = df["Low"]
        volume = df["Volume"]

        # Generate signals based on strategy
        signals = _generate_signals(df, strategy)

        # Simulate trades
        trades = []
        equity_curve = [initial_capital]
        capital = initial_capital
        position = None
        max_equity = initial_capital
        max_drawdown = 0

        for i in range(len(df)):
            current_price = float(close.iloc[i])
            date_str = str(df.index[i].date()) if hasattr(df.index[i], 'date') else str(df.index[i])

            if signals[i] == 1 and position is None:  # BUY signal
                size = int((capital * position_size_pct / 100) / current_price)
                if size > 0:
                    position = {
                        "entryPrice": current_price,
                        "quantity": size,
                        "entryDate": date_str,
                        "entryIndex": i,
                    }

            elif signals[i] == -1 and position is not None:  # SELL signal
                pnl = (current_price - position["entryPrice"]) * position["quantity"]
                trade = {
                    "entryDate": position["entryDate"],
                    "exitDate": date_str,
                    "entryPrice": position["entryPrice"],
                    "exitPrice": current_price,
                    "quantity": position["quantity"],
                    "pnl": round(pnl, 2),
                    "pnlPercent": round((current_price / position["entryPrice"] - 1) * 100, 2),
                    "duration": i - position["entryIndex"],
                }
                trades.append(trade)
                capital += pnl
                position = None

            # Track equity
            if position:
                current_equity = capital + (current_price - position["entryPrice"]) * position["quantity"]
            else:
                current_equity = capital
            equity_curve.append(current_equity)

            if current_equity > max_equity:
                max_equity = current_equity
            dd = (max_equity - current_equity) / max_equity * 100
            if dd > max_drawdown:
                max_drawdown = dd

        # Close any remaining position
        if position:
            current_price = float(close.iloc[-1])
            pnl = (current_price - position["entryPrice"]) * position["quantity"]
            capital += pnl
            trades.append({
                "entryDate": position["entryDate"],
                "exitDate": str(df.index[-1].date()) if hasattr(df.index[-1], 'date') else str(df.index[-1]),
                "entryPrice": position["entryPrice"],
                "exitPrice": current_price,
                "quantity": position["quantity"],
                "pnl": round(pnl, 2),
                "pnlPercent": round((current_price / position["entryPrice"] - 1) * 100, 2),
                "duration": len(df) - position["entryIndex"],
            })

        # Calculate metrics
        metrics = _calculate_metrics(trades, equity_curve, initial_capital, capital, len(df))

        return {
            "symbol": symbol,
            "strategy": STRATEGIES.get(strategy, {"name": strategy, "description": ""}),
            "period": period,
            "interval": interval,
            "initialCapital": initial_capital,
            "finalCapital": round(capital, 2),
            "metrics": metrics,
            "trades": trades,
            "equityCurve": [round(e, 2) for e in equity_curve[::max(1, len(equity_curve) // 100)]],  # Downsample
            "maxDrawdown": round(max_drawdown, 2),
            "totalTrades": len(trades),
        }

    except Exception as e:
        return {"error": str(e)}


def _generate_signals(df: pd.DataFrame, strategy: str) -> List[int]:
    """Generate buy (1) / sell (-1) / hold (0) signals."""
    close = df["Close"]
    signals = [0] * len(df)

    if strategy == "rsi_oversold":
        rsi = calc_rsi(close, 14)
        for i in range(1, len(df)):
            if not pd.isna(rsi.iloc[i]):
                if rsi.iloc[i] < 30 and rsi.iloc[i - 1] >= 30:
                    signals[i] = 1
                elif rsi.iloc[i] > 70 and rsi.iloc[i - 1] <= 70:
                    signals[i] = -1

    elif strategy == "macd_crossover":
        macd = calc_macd(close)
        for i in range(1, len(df)):
            if not pd.isna(macd["macd"].iloc[i]) and not pd.isna(macd["signal"].iloc[i]):
                if macd["macd"].iloc[i] > macd["signal"].iloc[i] and macd["macd"].iloc[i - 1] <= macd["signal"].iloc[i - 1]:
                    signals[i] = 1
                elif macd["macd"].iloc[i] < macd["signal"].iloc[i] and macd["macd"].iloc[i - 1] >= macd["signal"].iloc[i - 1]:
                    signals[i] = -1

    elif strategy == "ema_crossover":
        ema9 = calc_ema(close, 9)
        ema21 = calc_ema(close, 21)
        for i in range(1, len(df)):
            if not pd.isna(ema9.iloc[i]) and not pd.isna(ema21.iloc[i]):
                if ema9.iloc[i] > ema21.iloc[i] and ema9.iloc[i - 1] <= ema21.iloc[i - 1]:
                    signals[i] = 1
                elif ema9.iloc[i] < ema21.iloc[i] and ema9.iloc[i - 1] >= ema21.iloc[i - 1]:
                    signals[i] = -1

    elif strategy == "bollinger_bounce":
        bb = calc_bollinger_bands(close)
        for i in range(1, len(df)):
            if not pd.isna(bb["lower"].iloc[i]):
                if close.iloc[i] <= bb["lower"].iloc[i] and close.iloc[i - 1] > bb["lower"].iloc[i - 1]:
                    signals[i] = 1
                elif close.iloc[i] >= bb["upper"].iloc[i] and close.iloc[i - 1] < bb["upper"].iloc[i - 1]:
                    signals[i] = -1

    elif strategy == "supertrend":
        st = calc_supertrend(df["High"], df["Low"], close)
        for i in range(1, len(df)):
            if not pd.isna(st["direction"].iloc[i]):
                if st["direction"].iloc[i] == 1 and st["direction"].iloc[i - 1] == -1:
                    signals[i] = 1
                elif st["direction"].iloc[i] == -1 and st["direction"].iloc[i - 1] == 1:
                    signals[i] = -1

    return signals


def _calculate_metrics(trades, equity_curve, initial_capital, final_capital, num_bars) -> Dict[str, Any]:
    """Calculate performance metrics."""
    if not trades:
        return {"totalReturn": 0, "winRate": 0, "sharpeRatio": 0, "profitFactor": 0}

    winning = [t for t in trades if t["pnl"] > 0]
    losing = [t for t in trades if t["pnl"] <= 0]

    total_profit = sum(t["pnl"] for t in winning)
    total_loss = abs(sum(t["pnl"] for t in losing))

    win_rate = len(winning) / len(trades) * 100 if trades else 0
    profit_factor = total_profit / total_loss if total_loss > 0 else (999.99 if total_profit > 0 else 0)
    total_return = ((final_capital - initial_capital) / initial_capital) * 100

    # CAGR (rough approximation based on trading days)
    years = num_bars / 252
    cagr = ((final_capital / initial_capital) ** (1 / years) - 1) * 100 if years > 0 and final_capital > 0 else 0

    # Sharpe & Sortino
    returns = [t["pnlPercent"] / 100 for t in trades]
    avg_return = np.mean(returns) if returns else 0
    std_return = np.std(returns) if len(returns) > 1 else 1
    downside_returns = [r for r in returns if r < 0]
    downside_std = np.std(downside_returns) if len(downside_returns) > 1 else 1

    sharpe = (avg_return / std_return * (252 ** 0.5)) if std_return > 0 else 0
    sortino = (avg_return / downside_std * (252 ** 0.5)) if downside_std > 0 else 0

    avg_win = np.mean([t["pnl"] for t in winning]) if winning else 0
    avg_loss = np.mean([t["pnl"] for t in losing]) if losing else 0
    avg_duration = np.mean([t["duration"] for t in trades]) if trades else 0

    return {
        "totalReturn": round(total_return, 2),
        "cagr": round(cagr, 2),
        "winRate": round(win_rate, 1),
        "profitFactor": round(profit_factor, 2),
        "sharpeRatio": round(sharpe, 2),
        "sortinoRatio": round(sortino, 2),
        "totalProfit": round(total_profit, 2),
        "totalLoss": round(total_loss, 2),
        "avgWin": round(avg_win, 2),
        "avgLoss": round(avg_loss, 2),
        "avgDuration": round(avg_duration, 1),
        "largestWin": round(max((t["pnl"] for t in trades), default=0), 2),
        "largestLoss": round(min((t["pnl"] for t in trades), default=0), 2),
    }
