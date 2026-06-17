"""
Smart_Trade+ Trading Router
API endpoints for paper trading and backtesting.
"""
from fastapi import APIRouter, Query, Body, HTTPException
from typing import Optional, List, Dict, Any
from app.trading import service, backtest

router = APIRouter(prefix="/api/trading", tags=["Paper Trading & Backtesting"])


@router.post("/order")
async def place_order(body: dict = Body(...)):
    """Place a paper trade order."""
    symbol = body.get("symbol")
    side = body.get("side")
    quantity = body.get("quantity")
    
    if not all([symbol, side, quantity]):
        raise HTTPException(status_code=400, detail="Missing required fields: symbol, side, quantity")
        
    return await service.place_order(
        symbol=symbol,
        side=side,
        quantity=quantity,
        order_type=body.get("orderType", "MARKET"),
        price=body.get("price"),
        stop_loss=body.get("stopLoss"),
        take_profit=body.get("takeProfit")
    )


@router.get("/positions")
async def get_positions():
    """Get all open positions."""
    return await service.get_positions()


@router.put("/position/{position_id}")
async def modify_position(position_id: str, body: dict = Body(...)):
    """Modify an open position."""
    return await service.modify_position(
        position_id,
        stop_loss=body.get("stopLoss"),
        take_profit=body.get("takeProfit")
    )


@router.delete("/position/{position_id}")
async def close_position(position_id: str):
    """Close an open position."""
    return await service.close_position(position_id)


@router.get("/history")
async def get_history():
    """Get trade history."""
    return {"history": await service.get_trade_history()}


@router.get("/portfolio")
async def get_portfolio():
    """Get portfolio summary and metrics."""
    return await service.get_portfolio()


@router.post("/backtest")
async def run_backtest(body: dict = Body(...)):
    """Run a strategy backtest."""
    symbol = body.get("symbol")
    strategy = body.get("strategy")
    
    if not all([symbol, strategy]):
        raise HTTPException(status_code=400, detail="Missing required fields: symbol, strategy")
        
    return await backtest.run_backtest(
        symbol=symbol,
        strategy=strategy,
        period=body.get("period", "1y"),
        interval=body.get("interval", "1d"),
        initial_capital=body.get("initialCapital", 100000.0),
        position_size_pct=body.get("positionSizePct", 100.0)
    )

@router.get("/strategies")
async def get_strategies():
    """Get available backtesting strategies."""
    return {"strategies": backtest.STRATEGIES}
