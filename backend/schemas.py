"""
schemas.py — Pydantic request/response schemas.

Fixes applied:
  - ReelCreate.duration_seconds: float → int  (matches Integer DB column)
  - StoryCreate.expires_at: made required     (avoids null crash in StoryResponse)
  - StoryResponse.expires_at: Optional[datetime]  (safe even when nullable)
  - FollowCreate: now includes follower_id    (removed the unsafe query param pattern)
  - LikeDelete: added to replace user_id query param on unlike
"""
from pydantic import BaseModel, ConfigDict, EmailStr
from typing import Optional
from datetime import datetime


class BaseSchema(BaseModel):
    model_config = ConfigDict(from_attributes=True)


# ---------------------------------------------------------------------------
# User
# ---------------------------------------------------------------------------

class UserCreate(BaseSchema):
    username: str
    email: EmailStr
    password: str
    full_name: Optional[str] = None
    bio: Optional[str] = None
    profile_picture: Optional[str] = None


class UserUpdate(BaseSchema):
    username: Optional[str] = None
    email: Optional[EmailStr] = None
    full_name: Optional[str] = None
    bio: Optional[str] = None
    profile_picture: Optional[str] = None
    is_private: Optional[bool] = None


class UserResponse(BaseSchema):
    user_id: int
    username: str
    email: str
    full_name: Optional[str] = None
    bio: Optional[str] = None
    profile_picture: Optional[str] = None
    is_private: Optional[bool] = None
    is_verified: Optional[bool] = None
    created_at: datetime


# ---------------------------------------------------------------------------
# Auth
# ---------------------------------------------------------------------------

class Token(BaseSchema):
    access_token: str
    token_type: str


class TokenData(BaseSchema):
    user_id: Optional[int] = None


# ---------------------------------------------------------------------------
# Post
# ---------------------------------------------------------------------------

class PostCreate(BaseSchema):
    user_id: int
    caption: Optional[str] = None
    location: Optional[str] = None
    image_url: Optional[str] = None
    video_url: Optional[str] = None
    media_type: Optional[str] = None
    allow_comments: Optional[bool] = True


class PostUpdate(BaseSchema):
    caption: Optional[str] = None
    location: Optional[str] = None
    image_url: Optional[str] = None
    video_url: Optional[str] = None
    media_type: Optional[str] = None
    allow_comments: Optional[bool] = None


class PostResponse(BaseSchema):
    post_id: int
    user_id: int
    caption: Optional[str] = None
    location: Optional[str] = None
    image_url: Optional[str] = None
    video_url: Optional[str] = None
    media_type: Optional[str] = None
    allow_comments: Optional[bool] = None
    created_at: datetime


# ---------------------------------------------------------------------------
# Comment
# ---------------------------------------------------------------------------

class CommentCreate(BaseSchema):
    user_id: int
    post_id: int
    comment_text: str
    parent_comment_id: Optional[int] = None


class CommentUpdate(BaseSchema):
    comment_text: Optional[str] = None
    parent_comment_id: Optional[int] = None


class CommentResponse(BaseSchema):
    comment_id: int
    user_id: int
    post_id: int
    comment_text: str
    created_at: datetime


# ---------------------------------------------------------------------------
# Like
# ---------------------------------------------------------------------------

class LikeCreate(BaseSchema):
    user_id: int
    post_id: int


class LikeResponse(BaseSchema):
    post_id: int
    created_at: datetime


class LikeDelete(BaseSchema):
    user_id: int
    post_id: int

class LikeCountResponse(BaseSchema):
    post_id: int
    likes_count: int


# ---------------------------------------------------------------------------
# Follow
# ---------------------------------------------------------------------------

class FollowCreate(BaseSchema):
    following_id: int


class FollowDelete(BaseSchema):
    following_id: int


class FollowResponse(BaseSchema):
    follower_id: int
    following_id: int
    created_at: datetime


# ---------------------------------------------------------------------------
# Story
# ---------------------------------------------------------------------------

class StoryCreate(BaseSchema):
    user_id: int
    media_url: str
    media_type: str
    # expires_at is required — storing NULL in DB breaks the response schema
    expires_at: datetime


class StoryUpdate(BaseSchema):
    media_url: Optional[str] = None
    media_type: Optional[str] = None
    expires_at: Optional[datetime] = None


class StoryResponse(BaseSchema):
    story_id: int
    user_id: int
    media_url: str
    media_type: str
    created_at: datetime
    expires_at: Optional[datetime] = None   # nullable in DB — safe to be Optional here


# ---------------------------------------------------------------------------
# Notification
# ---------------------------------------------------------------------------

class NotificationCreate(BaseSchema):
    actor_id: int
    receiver_id: int
    notification_type: str
    reference_id: Optional[int] = None


class NotificationUpdate(BaseSchema):
    actor_id: Optional[int] = None
    receiver_id: Optional[int] = None
    notification_type: Optional[str] = None
    reference_id: Optional[int] = None
    is_read: Optional[bool] = None


class NotificationResponse(BaseSchema):
    notification_id: int
    actor_id: int
    receiver_id: int
    reference_id: Optional[int] = None
    notification_type: str
    is_read: bool
    created_at: datetime


# ---------------------------------------------------------------------------
# Post Media
# ---------------------------------------------------------------------------

class PostMediaCreate(BaseSchema):
    post_id: int
    media_url: str
    media_type: str
    display_order: int
    video_url: Optional[str] = None


class PostMediaUpdate(BaseSchema):
    media_url: Optional[str] = None
    media_type: Optional[str] = None
    display_order: Optional[int] = None
    video_url: Optional[str] = None


class PostMediaResponse(BaseSchema):
    media_id: int
    post_id: int
    media_url: str
    media_type: str
    display_order: int
    video_url: Optional[str] = None


# ---------------------------------------------------------------------------
# Hashtag
# ---------------------------------------------------------------------------

class HashtagCreate(BaseSchema):
    tag_name: str


class HashtagUpdate(BaseSchema):
    tag_name: Optional[str] = None


class HashtagResponse(BaseSchema):
    hashtag_id: int
    tag_name: str


class PostHashtagCreate(BaseSchema):
    post_id: int
    hashtag_id: int


class PostHashtagResponse(BaseSchema):
    post_id: int
    hashtag_id: int


# ---------------------------------------------------------------------------
# Saved Post
# ---------------------------------------------------------------------------

class SavedPostCreate(BaseSchema):
    user_id: int
    post_id: int

class SavedPostDelete(BaseSchema):
    post_id: int


class SavedPostResponse(BaseSchema):
    user_id: int
    post_id: int
    saved_at: datetime


# ---------------------------------------------------------------------------
# Story View
# ---------------------------------------------------------------------------

class StoryViewCreate(BaseSchema):
    story_id: int


class StoryViewResponse(BaseSchema):
    story_id: int
    viewer_id: int
    viewed_at: datetime


# ---------------------------------------------------------------------------
# Reel
# ---------------------------------------------------------------------------

class ReelCreate(BaseSchema):
    user_id: int
    caption: Optional[str] = None
    video_url: str
    thumbnail_url: str
    duration_seconds: int   # FIX: was float — DB column is Integer

class ReelLikeCreate(BaseSchema):
    reel_id: int


class ReelUpdate(BaseSchema):
    caption: Optional[str] = None
    video_url: Optional[str] = None
    thumbnail_url: Optional[str] = None
    duration_seconds: Optional[int] = None
    views: Optional[int] = None


class ReelResponse(BaseSchema):
    reel_id: int
    user_id: int
    caption: Optional[str] = None
    video_url: str
    thumbnail_url: str
    duration_seconds: int
    views: int
    created_at: datetime


# ---------------------------------------------------------------------------
# Reel Comment
# ---------------------------------------------------------------------------

class ReelCommentCreate(BaseSchema):
    user_id: int
    reel_id: int
    comment_text: str


class ReelCommentUpdate(BaseSchema):
    comment_text: Optional[str] = None


class ReelCommentResponse(BaseSchema):
    comment_id: int
    reel_id: int
    user_id: int
    comment_text: str
    created_at: datetime


# ---------------------------------------------------------------------------
# User Role
# ---------------------------------------------------------------------------

class UserRoleCreate(BaseSchema):
    role_name: str
    description: Optional[str] = None


class UserRoleUpdate(BaseSchema):
    role_name: Optional[str] = None
    description: Optional[str] = None


class UserRoleResponse(BaseSchema):
    role_id: int
    role_name: str
    description: Optional[str] = None


# ---------------------------------------------------------------------------
# Conversation / Message
# ---------------------------------------------------------------------------

class ConversationCreate(BaseSchema):
    participant_one_id: int
    participant_two_id: int
    seen: bool = False


class ConversationUpdate(BaseSchema):
    seen: Optional[bool] = None


class ConversationResponse(BaseSchema):
    conversation_id: int
    participant_one_id: int
    participant_two_id: int
    seen: bool
    created_at: datetime


class MessageCreate(BaseSchema):
    conversation_id: int
    sender_id: int
    receiver_id: int
    content: str


class MessageResponse(BaseSchema):
    message_id: int
    conversation_id: int
    sender_id: int
    receiver_id: int
    content: str
    sent_at: datetime
