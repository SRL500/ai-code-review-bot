from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from app.db.session import get_db
from app.db.models.review import Review, ReviewComment

router = APIRouter()

@router.get("/analytics")
async def get_analytics(db: AsyncSession = Depends(get_db)):
    # Reviews by status
    result = await db.execute(
        select(Review.status, func.count(Review.id)).group_by(Review.status)
    )
    status_counts = {row[0]: row[1] for row in result.fetchall()}
    
    # Comment severity breakdown
    result = await db.execute(
        select(ReviewComment.severity, func.count(ReviewComment.id)).group_by(ReviewComment.severity)
    )
    severity_counts = {row[0]: row[1] for row in result.fetchall()}
    
    # Total reviews
    total = await db.execute(select(func.count(Review.id)))
    
    return {
        "total_reviews": total.scalar(),
        "reviews_by_status": status_counts,
        "findings_by_severity": severity_counts,
        "bugs_found": severity_counts.get("critical", 0) + severity_counts.get("warning", 0),
    }