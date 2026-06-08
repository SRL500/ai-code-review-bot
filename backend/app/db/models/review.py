import uuid
from datetime import datetime
from sqlalchemy import Column, String, Integer, DateTime, ForeignKey, Text, Float
from sqlalchemy.dialects.postgresql import UUID, JSONB
from sqlalchemy.orm import relationship
from app.db.base import Base

class Review(Base):
    __tablename__ = "reviews"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    pull_request_id = Column(UUID(as_uuid=True), ForeignKey("pull_requests.id"))
    triggered_by_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=True)
    status = Column(String(20), default="pending")  # pending, running, completed, failed
    github_review_id = Column(String(50), nullable=True)
    recommendation = Column(String(30), nullable=True)  # APPROVE, REQUEST_CHANGES, COMMENT
    summary = Column(Text, nullable=True)
    critical_count = Column(Integer, default=0)
    warning_count = Column(Integer, default=0)
    suggestion_count = Column(Integer, default=0)
    review_duration_seconds = Column(Float, nullable=True)
    ai_provider = Column(String(50), nullable=True)
    ai_model = Column(String(100), nullable=True)
    token_count = Column(Integer, default=0)
    agent_results = Column(JSONB, nullable=True)  # Raw agent outputs
    created_at = Column(DateTime, default=datetime.utcnow)
    completed_at = Column(DateTime, nullable=True)
    
    pull_request = relationship("PullRequest", back_populates="reviews")
    triggered_by = relationship("User", back_populates="reviews")
    comments = relationship("ReviewComment", back_populates="review")

class ReviewComment(Base):
    __tablename__ = "review_comments"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    review_id = Column(UUID(as_uuid=True), ForeignKey("reviews.id"))
    github_comment_id = Column(String(50), nullable=True)
    file_path = Column(String(1000))
    line_number = Column(Integer, nullable=True)
    category = Column(String(50))  # bug, security, performance, etc.
    severity = Column(String(20))  # critical, warning, suggestion
    title = Column(String(500))
    body = Column(Text)
    suggested_fix = Column(Text, nullable=True)
    confidence_score = Column(Float, default=0.8)
    agent = Column(String(100), nullable=True)  # which agent found it
    is_accepted = Column(String(20), nullable=True)  # accepted, ignored, null
    created_at = Column(DateTime, default=datetime.utcnow)
    
    review = relationship("Review", back_populates="comments")