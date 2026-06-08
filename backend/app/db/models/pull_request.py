import uuid
from datetime import datetime
from sqlalchemy import Column, String, Integer, DateTime, ForeignKey, Text, Boolean
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from app.db.base import Base

class PullRequest(Base):
    __tablename__ = "pull_requests"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    repository_id = Column(UUID(as_uuid=True), ForeignKey("repositories.id"))
    github_pr_number = Column(Integer, nullable=False)
    github_pr_id = Column(String(50), unique=True)
    title = Column(String(500))
    body = Column(Text, nullable=True)
    author_login = Column(String(100))
    author_avatar = Column(Text, nullable=True)
    head_sha = Column(String(50))
    base_sha = Column(String(50))
    head_branch = Column(String(300))
    base_branch = Column(String(300))
    state = Column(String(20), default="open")  # open, closed, merged
    files_changed = Column(Integer, default=0)
    additions = Column(Integer, default=0)
    deletions = Column(Integer, default=0)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    repository = relationship("Repository", back_populates="pull_requests")
    reviews = relationship("Review", back_populates="pull_request")