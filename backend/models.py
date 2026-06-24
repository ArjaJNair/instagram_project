"""
models.py — SQLAlchemy ORM models for the Instagram clone.

Fixes applied:
  - All `datetime.utcnow` replaced with `lambda: datetime.now(timezone.utc)`
    to avoid the DeprecationWarning in Python 3.12+ and to produce
    timezone-aware datetimes throughout.
"""
from datetime import datetime, timezone
from sqlalchemy import String, Integer, Boolean, Text, ForeignKey, DateTime
from sqlalchemy.orm import Mapped, mapped_column, relationship
from .database import Base


def _now() -> datetime:
    """Return the current UTC time as a timezone-aware datetime."""
    return datetime.now(timezone.utc)


class UserRole(Base):
    __tablename__ = "user_role"

    role_id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    role_name: Mapped[str] = mapped_column(String(100), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=True)

    users = relationship("User", back_populates="role")


class User(Base):
    __tablename__ = "users"

    user_id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    role_id: Mapped[int] = mapped_column(ForeignKey("user_role.role_id"), nullable=False)
    username: Mapped[str] = mapped_column(String(100), unique=True, nullable=False)
    email: Mapped[str] = mapped_column(String(150), unique=True, nullable=False)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    full_name: Mapped[str] = mapped_column(String(100), nullable=True)
    bio: Mapped[str] = mapped_column(Text, nullable=True)
    profile_picture: Mapped[str] = mapped_column(String(255), nullable=True)
    is_private: Mapped[bool] = mapped_column(Boolean, default=False)
    is_verified: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_now, onupdate=_now
    )

    role = relationship("UserRole", back_populates="users")
    posts = relationship("Post", back_populates="user")
    comments = relationship("Comment", back_populates="user")
    received_notifications = relationship(
        "Notification",
        foreign_keys="Notification.receiver_id",
        back_populates="receiver",
    )
    sent_notifications = relationship(
        "Notification",
        foreign_keys="Notification.actor_id",
        back_populates="actor",
    )
class Message(Base):
    __tablename__ = "messages"
    message_id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        autoincrement=True)

    conversation_id: Mapped[int] = mapped_column(
        ForeignKey("conversations.conversation_id"),
        nullable=False)

    sender_id: Mapped[int] = mapped_column(
        ForeignKey("users.user_id"),
        nullable=False)

    receiver_id: Mapped[int] = mapped_column(
        ForeignKey("users.user_id"),
        nullable=False)

    content: Mapped[str] = mapped_column(
        Text,
        nullable=False)

    sent_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=_now)

    conversation = relationship(
        "Conversation",
        back_populates="messages")
    sender = relationship(
        "User",
        foreign_keys=[sender_id])

    receiver = relationship(
        "User",
        foreign_keys=[receiver_id])
    
class Conversation(Base):
    __tablename__ = "conversations"

    conversation_id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        autoincrement=True
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=_now
    )

    participant_one_id: Mapped[int] = mapped_column(
        ForeignKey("users.user_id"),
        nullable=False
    )

    participant_two_id: Mapped[int] = mapped_column(
        ForeignKey("users.user_id"),
        nullable=False
    )

    seen: Mapped[bool] = mapped_column(
        Boolean,
        default=False,
        nullable=False
    )

    messages = relationship(
        "Message",
        back_populates="conversation"
    )
    participant_one = relationship(
        "User",
        foreign_keys=[participant_one_id]
    )
    participant_two = relationship(
        "User",
        foreign_keys=[participant_two_id]
    )

class Follow(Base):
    __tablename__ = "follows"

    follower_id: Mapped[int] = mapped_column(
        ForeignKey("users.user_id"), primary_key=True
    )
    following_id: Mapped[int] = mapped_column(
        ForeignKey("users.user_id"), primary_key=True
    )
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)

    follower = relationship("User", foreign_keys=[follower_id])
    following = relationship("User", foreign_keys=[following_id])


class Post(Base):
    __tablename__ = "posts"

    post_id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.user_id"), nullable=False)
    caption: Mapped[str] = mapped_column(Text, nullable=True)
    location: Mapped[str] = mapped_column(String(255), nullable=True)
    image_url: Mapped[str] = mapped_column(String(255), nullable=True)
    video_url: Mapped[str] = mapped_column(String(255), nullable=True)
    media_type: Mapped[str] = mapped_column(String(50), nullable=True)
    allow_comments: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_now, onupdate=_now
    )

    user = relationship("User", back_populates="posts")
    media = relationship("PostMedia", back_populates="post")
    comments = relationship("Comment", back_populates="post")


class PostMedia(Base):
    __tablename__ = "post_media"

    media_id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    post_id: Mapped[int] = mapped_column(ForeignKey("posts.post_id"), nullable=False)
    media_url: Mapped[str] = mapped_column(String(255), nullable=False)
    media_type: Mapped[str] = mapped_column(String(50), nullable=False)
    display_order: Mapped[int] = mapped_column(Integer, nullable=False)
    video_url: Mapped[str] = mapped_column(String(255), nullable=True)

    post = relationship("Post", back_populates="media")


class Comment(Base):
    __tablename__ = "comments"

    comment_id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    post_id: Mapped[int] = mapped_column(ForeignKey("posts.post_id"), nullable=False)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.user_id"), nullable=False)
    parent_comment_id: Mapped[int] = mapped_column(
        ForeignKey("comments.comment_id"), nullable=True
    )
    comment_text: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)

    post = relationship("Post", back_populates="comments")
    user = relationship("User", back_populates="comments")
    replies = relationship("Comment", backref="parent", remote_side=[comment_id])


class PostLike(Base):
    __tablename__ = "post_likes"

    user_id: Mapped[int] = mapped_column(ForeignKey("users.user_id"), primary_key=True)
    post_id: Mapped[int] = mapped_column(ForeignKey("posts.post_id"), primary_key=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)


class Hashtag(Base):
    __tablename__ = "hashtags"

    hashtag_id: Mapped[int] = mapped_column(
        Integer, primary_key=True, autoincrement=True
    )
    tag_name: Mapped[str] = mapped_column(String(100), unique=True, nullable=False)


class PostHashtag(Base):
    __tablename__ = "post_hashtags"

    post_id: Mapped[int] = mapped_column(
        ForeignKey("posts.post_id"), primary_key=True
    )
    hashtag_id: Mapped[int] = mapped_column(
        ForeignKey("hashtags.hashtag_id"), primary_key=True
    )


class SavedPost(Base):
    __tablename__ = "saved_posts"

    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.user_id"), primary_key=True
    )
    post_id: Mapped[int] = mapped_column(
        ForeignKey("posts.post_id"), primary_key=True
    )
    saved_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)


class Story(Base):
    __tablename__ = "stories"

    story_id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.user_id"), nullable=False
    )
    media_url: Mapped[str] = mapped_column(String(255), nullable=False)
    media_type: Mapped[str] = mapped_column(String(50), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=True)


class StoryView(Base):
    __tablename__ = "story_views"

    story_id: Mapped[int] = mapped_column(
        ForeignKey("stories.story_id"), primary_key=True
    )
    viewer_id: Mapped[int] = mapped_column(
        ForeignKey("users.user_id"), primary_key=True
    )
    viewed_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)


class Reel(Base):
    __tablename__ = "reels"

    reel_id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.user_id"), nullable=False)
    caption: Mapped[str] = mapped_column(Text, nullable=True)
    video_url: Mapped[str] = mapped_column(String(255), nullable=False)
    thumbnail_url: Mapped[str] = mapped_column(String(255), nullable=False)
    duration_seconds: Mapped[int] = mapped_column(Integer, nullable=False)
    views: Mapped[int] = mapped_column(Integer, default=0)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)

    likes = relationship("ReelLike", back_populates="reel")


class ReelLike(Base):
    __tablename__ = "reel_likes"

    user_id: Mapped[int] = mapped_column(ForeignKey("users.user_id"), primary_key=True)
    reel_id: Mapped[int] = mapped_column(ForeignKey("reels.reel_id"), primary_key=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)

    reel = relationship("Reel", back_populates="likes")


class ReelComment(Base):
    __tablename__ = "reel_comments"

    comment_id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    reel_id: Mapped[int] = mapped_column(ForeignKey("reels.reel_id"), nullable=False)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.user_id"), nullable=False)
    comment_text: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)


class Notification(Base):
    __tablename__ = "notifications"

    notification_id: Mapped[int] = mapped_column(
        Integer, primary_key=True, autoincrement=True
    )
    receiver_id: Mapped[int] = mapped_column(
        ForeignKey("users.user_id"), nullable=False
    )
    actor_id: Mapped[int] = mapped_column(
        ForeignKey("users.user_id"), nullable=False
    )
    notification_type: Mapped[str] = mapped_column(String(50), nullable=False)
    reference_id: Mapped[int] = mapped_column(Integer, nullable=True)
    is_read: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_now)

    receiver = relationship(
        "User", foreign_keys=[receiver_id], back_populates="received_notifications"
    )
    actor = relationship(
        "User", foreign_keys=[actor_id], back_populates="sent_notifications"
    )
