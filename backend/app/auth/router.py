from fastapi import APIRouter

router = APIRouter(prefix="/api/auth", tags=["Authentication"])

@router.get("/me")
async def get_me():
    return {
        "user": {
            "id": "u_1",
            "name": "Demo User",
            "email": "demo@smarttrade.ai",
            "role": "trader"
        }
    }
