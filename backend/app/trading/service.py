"""
Smart_Trade+ Paper Trading Engine
Simulates trades, tracks positions, and calculates performance metrics.
"""
from typing import Dict, Any, List, Optional
from datetime import datetime
import uuid
import math

# In-memory storage (will be replaced with database in production)
_positions: Dict[str, Dict] = {}
_trade_history: List[Dict] = []
_portfolio = {
    "balance": 1000000.0,  # Starting with ₹10,00,000 or $10,000 equivalent
    "initial_balance": 1000000.0,
    "total_pnl": 0.0,
    "total_trades": 0,
    "winning_trades": 0,
    "losing_trades": 0,
}


async def place_order(
    symbol: str,
    side: str,  # "BUY" or "SELL"
    quantity: int,
    order_type: str = "MARKET",
    price: Optional[float] = None,
    stop_loss: Optional[float] = None,
    take_profit: Optional[float] = None,
) -> Dict[str, Any]:
    """Place a paper trade order."""
    from app.market.service import get_quote

    quote = await get_quote(symbol)
    current_price = quote.get("price", 0)

    if current_price <= 0:
        return {"error": f"Unable to get price for {symbol}"}

    entry_price = price if (order_type == "LIMIT" and price) else current_price
    total_value = entry_price * quantity

    if side == "BUY" and total_value > _portfolio["balance"]:
        return {"error": "Insufficient balance", "required": total_value, "available": _portfolio["balance"]}

    position_id = str(uuid.uuid4())[:8]
    position = {
        "id": position_id,
        "symbol": symbol,
        "name": quote.get("name", symbol),
        "side": side,
        "quantity": quantity,
        "entryPrice": entry_price,
        "currentPrice": current_price,
        "stopLoss": stop_loss,
        "takeProfit": take_profit,
        "pnl": 0.0,
        "pnlPercent": 0.0,
        "entryTime": datetime.now().isoformat(),
        "status": "OPEN",
        "orderType": order_type,
        "totalValue": total_value,
        "currency": quote.get("currency", "USD"),
    }

    _positions[position_id] = position
    if side == "BUY":
        _portfolio["balance"] -= total_value

    _portfolio["total_trades"] += 1

    return {"order": position, "message": f"Paper {side} order placed for {quantity} {symbol} at {entry_price}"}


async def get_positions() -> Dict[str, Any]:
    """Get all open positions with updated P&L."""
    from app.market.service import get_quote

    positions = []
    total_unrealized_pnl = 0.0

    for pos_id, pos in _positions.items():
        if pos["status"] == "OPEN":
            quote = await get_quote(pos["symbol"])
            current_price = quote.get("price", pos["currentPrice"])
            pos["currentPrice"] = current_price

            if pos["side"] == "BUY":
                pnl = (current_price - pos["entryPrice"]) * pos["quantity"]
            else:
                pnl = (pos["entryPrice"] - current_price) * pos["quantity"]

            pos["pnl"] = round(pnl, 2)
            pos["pnlPercent"] = round((pnl / (pos["entryPrice"] * pos["quantity"])) * 100, 2) if pos["entryPrice"] > 0 else 0
            total_unrealized_pnl += pnl
            positions.append(pos)

    return {
        "positions": positions,
        "totalUnrealizedPnl": round(total_unrealized_pnl, 2),
        "positionCount": len(positions),
    }


async def close_position(position_id: str) -> Dict[str, Any]:
    """Close a paper trade position."""
    if position_id not in _positions:
        return {"error": "Position not found"}

    pos = _positions[position_id]
    if pos["status"] != "OPEN":
        return {"error": "Position already closed"}

    from app.market.service import get_quote
    quote = await get_quote(pos["symbol"])
    exit_price = quote.get("price", pos["currentPrice"])

    if pos["side"] == "BUY":
        pnl = (exit_price - pos["entryPrice"]) * pos["quantity"]
    else:
        pnl = (pos["entryPrice"] - exit_price) * pos["quantity"]

    pos["status"] = "CLOSED"
    pos["exitPrice"] = exit_price
    pos["exitTime"] = datetime.now().isoformat()
    pos["pnl"] = round(pnl, 2)
    pos["pnlPercent"] = round((pnl / (pos["entryPrice"] * pos["quantity"])) * 100, 2)

    # Update portfolio
    _portfolio["balance"] += (pos["entryPrice"] * pos["quantity"]) + pnl
    _portfolio["total_pnl"] += pnl
    if pnl >= 0:
        _portfolio["winning_trades"] += 1
    else:
        _portfolio["losing_trades"] += 1

    _trade_history.append(pos.copy())
    del _positions[position_id]

    return {"trade": pos, "message": f"Position closed at {exit_price}, P&L: {pnl:.2f}"}


async def modify_position(position_id: str, stop_loss: Optional[float] = None, take_profit: Optional[float] = None) -> Dict[str, Any]:
    """Modify stop loss or take profit of a position."""
    if position_id not in _positions:
        return {"error": "Position not found"}

    pos = _positions[position_id]
    if stop_loss is not None:
        pos["stopLoss"] = stop_loss
    if take_profit is not None:
        pos["takeProfit"] = take_profit

    return {"position": pos, "message": "Position modified"}


async def get_trade_history() -> List[Dict]:
    """Get trade history."""
    return sorted(_trade_history, key=lambda x: x.get("exitTime", ""), reverse=True)


async def get_portfolio() -> Dict[str, Any]:
    """Get portfolio summary with performance metrics."""
    positions_data = await get_positions()
    total_trades = _portfolio["total_trades"]
    winning = _portfolio["winning_trades"]
    losing = _portfolio["losing_trades"]

    # Calculate metrics
    win_rate = (winning / (winning + losing) * 100) if (winning + losing) > 0 else 0
    total_pnl = _portfolio["total_pnl"]
    balance = _portfolio["balance"] + positions_data.get("totalUnrealizedPnl", 0)

    # Calculate equity values for invested amounts
    invested = sum(p["entryPrice"] * p["quantity"] for p in positions_data.get("positions", []))

    # Sharpe approximation
    returns = [(t.get("pnlPercent", 0) / 100) for t in _trade_history]
    if len(returns) > 1:
        avg_return = sum(returns) / len(returns)
        std_return = (sum((r - avg_return) ** 2 for r in returns) / len(returns)) ** 0.5
        sharpe = (avg_return / std_return * (252 ** 0.5)) if std_return > 0 else 0
    else:
        sharpe = 0

    # Max drawdown
    peak = _portfolio["initial_balance"]
    max_dd = 0
    running_balance = _portfolio["initial_balance"]
    for trade in _trade_history:
        running_balance += trade.get("pnl", 0)
        if running_balance > peak:
            peak = running_balance
        dd = (peak - running_balance) / peak * 100
        if dd > max_dd:
            max_dd = dd

    return {
        "balance": round(balance, 2),
        "initialBalance": _portfolio["initial_balance"],
        "totalPnl": round(total_pnl, 2),
        "unrealizedPnl": round(positions_data.get("totalUnrealizedPnl", 0), 2),
        "totalTrades": total_trades,
        "winningTrades": winning,
        "losingTrades": losing,
        "winRate": round(win_rate, 1),
        "sharpeRatio": round(sharpe, 2),
        "maxDrawdown": round(max_dd, 2),
        "invested": round(invested, 2),
        "openPositions": positions_data.get("positionCount", 0),
        "returnPercent": round(((balance - _portfolio["initial_balance"]) / _portfolio["initial_balance"]) * 100, 2),
    }
