import uuid
from datetime import datetime
from sqlalchemy import Column, String, Boolean, DateTime, Integer, ForeignKey, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from app.db.base import Base

class Repository(Base):
    __tablename__ = "repositories"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    github_repo_id = Column(String(50), unique=True, nullable=False)
    owner_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=True)
    full_name = Column(String(300), nullable=False)  # e.g., "org/repo"
    name = Column(String(200), nullable=False)
    owner_login = Column(String(100), nullable=False)
    is_private = Column(Boolean, default=False)
    installation_id = Column(String(50), nullable=True)
    is_active = Column(Boolean, default=True)
    review_config = Column(Text, nullable=True)  # JSON config
    total_prs_reviewed = Column(Integer, default=0)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    owner = relationship("User", back_populates="repositories")
    pull_requests = relationship("PullRequest", back_populates="repository")