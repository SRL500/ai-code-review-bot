from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from app.db.session import get_db

router = APIRouter()

@router.get("")
async def get_pull_requests(db: AsyncSession = Depends(get_db)):
    return {"pull_requests": []}