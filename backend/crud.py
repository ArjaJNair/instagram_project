"""
crud.py — Async CRUD helpers for all models.

Fixes applied:
  - FollowCRUD.follow(): check for existing follow before insert → HTTP 409 instead of DB crash
  - PostLikeCRUD.like(): check for existing like before insert → HTTP 409 instead of DB crash
  - SavedPostCRUD.save(): check for existing save before insert → HTTP 409 instead of DB crash
  - StoryViewCRUD.add_view(): check for existing view before insert → idempotent
  - PostHashtagCRUD.add_hashtag(): check for existing relation before insert → idempotent
"""
from fastapi import HTTPException, status
from datetime import datetime, timezone
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from .models import (
    User,
    Follow,
    Post,
    PostMedia,
    Comment,
    PostLike,
    Hashtag,
    PostHashtag,
    SavedPost,
    Story,
    StoryView,
    Reel,
    ReelComment,
    ReelLike,
    Notification,
    UserRole,
    Conversation,
    Message,
)


class BaseCRUD:
    model = None
    pk_field = None

    def __init__(self, db: AsyncSession):
        self.db = db

    async def create(self, **kwargs):
        obj = self.model(**kwargs)
        self.db.add(obj)
        await self.db.commit()
        await self.db.refresh(obj)
        return obj

    async def get(self, pk_value):
        result = await self.db.execute(
            select(self.model).where(
                getattr(self.model, self.pk_field) == pk_value
            )
        )
        return result.scalar_one_or_none()

    async def get_all(self):
        result = await self.db.execute(select(self.model))
        return result.scalars().all()

    async def update(self, pk_value, **kwargs):
        obj = await self.get(pk_value)
        if not obj:
            return None
        for key, value in kwargs.items():
            if hasattr(obj, key):
                setattr(obj, key, value)
        await self.db.commit()
        await self.db.refresh(obj)
        return obj

    async def delete(self, pk_value):
        obj = await self.get(pk_value)
        if not obj:
            return False
        await self.db.delete(obj)
        await self.db.commit()
        return True


class UserCRUD(BaseCRUD):
    model = User
    pk_field = "user_id"

    async def get_by_username(self, username: str):
        result = await self.db.execute(
            select(User).where(User.username == username)
        )
        return result.scalar_one_or_none()

    async def get_by_email(self, email: str):
        result = await self.db.execute(
            select(User).where(User.email == email)
        )
        return result.scalar_one_or_none()


class FollowCRUD:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def _get(self, follower_id: int, following_id: int):
        result = await self.db.execute(
            select(Follow).where(
                Follow.follower_id == follower_id,
                Follow.following_id == following_id,
            )
        )
        return result.scalar_one_or_none()

    async def follow(self, follower_id: int, following_id: int):
        """Create a follow relationship. Raises 409 if it already exists."""
        if follower_id == following_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="A user cannot follow themselves",
            )
        existing = await self._get(follower_id, following_id)
        if existing:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Already following this user",
            )
        follow = Follow(follower_id=follower_id, following_id=following_id)
        self.db.add(follow)
        await self.db.commit()
        return follow

    async def unfollow(self, follower_id: int, following_id: int):
        follow = await self._get(follower_id, following_id)
        if follow:
            await self.db.delete(follow)
            await self.db.commit()
            return True
        return False

    async def get_followers(self, user_id: int):
        result = await self.db.execute(
            select(Follow).where(Follow.following_id == user_id)
        )
        return result.scalars().all()

    async def get_following(self, user_id: int):
        result = await self.db.execute(
            select(Follow).where(Follow.follower_id == user_id)
        )
        return result.scalars().all()


class PostCRUD(BaseCRUD):
    model = Post
    pk_field = "post_id"


class PostMediaCRUD(BaseCRUD):
    model = PostMedia
    pk_field = "media_id"


class CommentCRUD(BaseCRUD):
    model = Comment
    pk_field = "comment_id"

    async def get_post_comments(self, post_id: int):
        result = await self.db.execute(
            select(Comment).where(Comment.post_id == post_id)
        )
        return result.scalars().all()


class PostLikeCRUD:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def _get(self, user_id: int, post_id: int):
        result = await self.db.execute(
            select(PostLike).where(
                PostLike.user_id == user_id,
                PostLike.post_id == post_id,
            )
        )
        return result.scalar_one_or_none()

    async def like(self, user_id: int, post_id: int):
        """Like a post. Raises 409 if the user already liked it."""
        existing = await self._get(user_id, post_id)
        if existing:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Post already liked",
            )
        like = PostLike(user_id=user_id, post_id=post_id)
        self.db.add(like)
        await self.db.commit()
        return like

    async def unlike(self, user_id: int, post_id: int):
        like = await self._get(user_id, post_id)
        if like:
            await self.db.delete(like)
            await self.db.commit()
            return True
        return False

    async def count_likes(self, post_id: int):
        result = await self.db.execute(
            select(func.count(PostLike.user_id)).where(PostLike.post_id == post_id)
        )
        return result.scalar()


class HashtagCRUD(BaseCRUD):
    model = Hashtag
    pk_field = "hashtag_id"

    async def search(self, term: str):
        result = await self.db.execute(
            select(Hashtag).where(Hashtag.tag_name.ilike(f"%{term}%"))
        )
        return result.scalars().all()


class StoryCRUD(BaseCRUD):
    model = Story
    pk_field = "story_id"

    async def get_active(self):
        now = datetime.now(timezone.utc)
        result = await self.db.execute(
            select(Story).where(Story.expires_at > now)
        )
        return result.scalars().all()


class ReelCRUD(BaseCRUD):
    model = Reel
    pk_field = "reel_id"


class ReelCommentCRUD(BaseCRUD):
    model = ReelComment
    pk_field = "comment_id"

    async def get_reel_comments(self, reel_id: int):
        result = await self.db.execute(
            select(ReelComment).where(ReelComment.reel_id == reel_id)
        )
        return result.scalars().all()


class NotificationCRUD(BaseCRUD):
    model = Notification
    pk_field = "notification_id"

    async def get_for_user(self, receiver_id: int):
        result = await self.db.execute(
            select(Notification).where(Notification.receiver_id == receiver_id)
            .order_by(Notification.created_at.desc())
        )
        return result.scalars().all()


class UserRoleCRUD(BaseCRUD):
    model = UserRole
    pk_field = "role_id"


class ConversationCRUD(BaseCRUD):
    model = Conversation
    pk_field = "conversation_id"

    async def update_seen(self, conversation_id: int, seen: bool):
        return await self.update(conversation_id, seen=seen)

    async def get_between_users(self, user_one_id: int, user_two_id: int):
        result = await self.db.execute(
            select(Conversation).where(
                (
                    (Conversation.participant_one_id == user_one_id)
                    & (Conversation.participant_two_id == user_two_id)
                )
                | (
                    (Conversation.participant_one_id == user_two_id)
                    & (Conversation.participant_two_id == user_one_id)
                )
            )
        )
        return result.scalar_one_or_none()

    async def get_for_user(self, user_id: int):
        result = await self.db.execute(
            select(Conversation)
            .where(
                (Conversation.participant_one_id == user_id)
                | (Conversation.participant_two_id == user_id)
            )
            .order_by(Conversation.created_at.desc())
        )
        return result.scalars().all()


class MessageCRUD(BaseCRUD):
    model = Message
    pk_field = "message_id"

    async def get_by_conversation(self, conversation_id: int):
        result = await self.db.execute(
            select(Message).where(Message.conversation_id == conversation_id)
            .order_by(Message.sent_at.asc())
        )
        return result.scalars().all()


class SavedPostCRUD:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def _get(self, user_id: int, post_id: int):
        result = await self.db.execute(
            select(SavedPost).where(
                SavedPost.user_id == user_id,
                SavedPost.post_id == post_id,
            )
        )
        return result.scalar_one_or_none()

    async def save(self, user_id: int, post_id: int):
        """Save a post. Raises 409 if already saved."""
        existing = await self._get(user_id, post_id)
        if existing:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Post already saved",
            )
        saved = SavedPost(user_id=user_id, post_id=post_id)
        self.db.add(saved)
        await self.db.commit()
        return saved

    async def get_all(self):
        result = await self.db.execute(select(SavedPost))
        return result.scalars().all()

    async def delete(self, user_id: int, post_id: int):
        saved = await self._get(user_id, post_id)
        if not saved:
            return False
        await self.db.delete(saved)
        await self.db.commit()
        return True

    async def get_user_saved(self, user_id: int):
        result = await self.db.execute(
            select(SavedPost).where(SavedPost.user_id == user_id)
        )
        return result.scalars().all()


class StoryViewCRUD:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def _get(self, story_id: int, viewer_id: int):
        result = await self.db.execute(
            select(StoryView).where(
                StoryView.story_id == story_id,
                StoryView.viewer_id == viewer_id,
            )
        )
        return result.scalar_one_or_none()

    async def add_view(self, story_id: int, viewer_id: int):
        """Record a story view. Idempotent — silently ignored if already viewed."""
        existing = await self._get(story_id, viewer_id)
        if existing:
            return existing   # already viewed — don't crash
        view = StoryView(story_id=story_id, viewer_id=viewer_id)
        self.db.add(view)
        await self.db.commit()
        return view

    async def get_all(self):
        result = await self.db.execute(select(StoryView))
        return result.scalars().all()

    async def delete(self, story_id: int, viewer_id: int):
        view = await self._get(story_id, viewer_id)
        if not view:
            return False
        await self.db.delete(view)
        await self.db.commit()
        return True


class PostHashtagCRUD:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def _get(self, post_id: int, hashtag_id: int):
        result = await self.db.execute(
            select(PostHashtag).where(
                PostHashtag.post_id == post_id,
                PostHashtag.hashtag_id == hashtag_id,
            )
        )
        return result.scalar_one_or_none()

    async def add_hashtag(self, post_id: int, hashtag_id: int):
        """Add a hashtag to a post. Idempotent — silently ignored if already linked."""
        existing = await self._get(post_id, hashtag_id)
        if existing:
            return existing
        relation = PostHashtag(post_id=post_id, hashtag_id=hashtag_id)
        self.db.add(relation)
        await self.db.commit()
        return relation

    async def get_all(self):
        result = await self.db.execute(select(PostHashtag))
        return result.scalars().all()

    async def delete(self, post_id: int, hashtag_id: int):
        relation = await self._get(post_id, hashtag_id)
        if not relation:
            return False
        await self.db.delete(relation)
        await self.db.commit()
        return True
