
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from . import crud
from .database import get_db
from .schemas import (
    UserCreate,
    UserUpdate,
    UserResponse,
    FollowCreate,
    FollowDelete,
    PostCreate,
    PostUpdate,
    PostResponse,
    PostMediaCreate,
    PostMediaResponse,
    CommentCreate,
    CommentResponse,
    LikeCreate,
    LikeDelete,
    HashtagCreate,
    HashtagResponse,
    PostHashtagCreate,
    SavedPostCreate,
    StoryCreate,
    StoryResponse,
    StoryViewCreate,
    ReelCreate,
    ReelUpdate,
    ReelResponse,
    ReelCommentCreate,
    ReelCommentResponse,
    NotificationCreate,
    NotificationResponse,
    UserRoleCreate,
    UserRoleResponse,
    ConversationCreate,
    ConversationUpdate,
    ConversationResponse,
    MessageCreate,
    MessageResponse,
)

router = APIRouter(tags=["Instagram API"])


# ===========================================================================
# Users
# ===========================================================================

@router.post("/users", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
async def create_user(
    user: UserCreate,
    db: AsyncSession = Depends(get_db),
):
    """Register a new user. Password is bcrypt-hashed before storage."""
    user_crud = crud.UserCRUD(db)

    # Check uniqueness before attempting insert
    if await user_crud.get_by_username(user.username):
        raise HTTPException(status.HTTP_409_CONFLICT, "Username already taken")
    if await user_crud.get_by_email(user.email):
        raise HTTPException(status.HTTP_409_CONFLICT, "Email already registered")

    role_db = crud.UserRoleCRUD(db)
    default_role = await role_db.get(1)
    if not default_role:
        default_role = await role_db.create(
            role_name="user",
            description="Default user role",
        )

    return await user_crud.create(
        role_id=default_role.role_id,
        username=user.username,
        email=user.email,
        password_hash=user.password,
        full_name=user.full_name or "",
        bio=user.bio or "",
        profile_picture=user.profile_picture or "",
        is_private=False,
        is_verified=False,
    )


@router.get("/users", response_model=list[UserResponse])
async def get_users(db: AsyncSession = Depends(get_db)):
    return await crud.UserCRUD(db).get_all()


@router.get("/users/{user_id}", response_model=UserResponse)
async def get_user(
    user_id: int,
    db: AsyncSession = Depends(get_db),
):
    user = await crud.UserCRUD(db).get(user_id)
    if not user:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "User not found")
    return user


@router.put("/users/{user_id}", response_model=UserResponse)   # FIX: was UserUpdate
async def update_user(
    user_id: int,
    user: UserUpdate,
    db: AsyncSession = Depends(get_db),
):
    updated = await crud.UserCRUD(db).update(
        user_id, **user.model_dump(exclude_unset=True)
    )
    if not updated:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "User not found")
    return updated


@router.delete("/users/{user_id}", status_code=status.HTTP_200_OK)
async def delete_user(
    user_id: int,
    db: AsyncSession = Depends(get_db),
):
    if not await crud.UserCRUD(db).delete(user_id):
        raise HTTPException(status.HTTP_404_NOT_FOUND, "User not found")
    return {"message": "User deleted"}


@router.post("/follow", status_code=status.HTTP_201_CREATED)
async def follow(
    follow: FollowCreate,           # FIX: follower_id now in body, not query param
    db: AsyncSession = Depends(get_db),
):
    await crud.FollowCRUD(db).follow(follow.follower_id, follow.following_id)
    return {"message": "Followed successfully"}


@router.delete("/follow")
async def unfollow(
    follow: FollowDelete,
    db: AsyncSession = Depends(get_db),
):
    success = await crud.FollowCRUD(db).unfollow(
        follow.follower_id, follow.following_id
    )
    if not success:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Relationship not found")
    return {"message": "Unfollowed successfully"}

@router.post("/posts", response_model=PostResponse, status_code=status.HTTP_201_CREATED)
async def create_post(
    post: PostCreate,
    db: AsyncSession = Depends(get_db),
):
    user = await crud.UserCRUD(db).get(post.user_id)
    if not user:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "User not found")
    try:
        return await crud.PostCRUD(db).create(**post.model_dump(exclude_unset=True))
    except Exception:
        raise HTTPException(status.HTTP_500_INTERNAL_SERVER_ERROR, "Error creating post")


@router.get("/posts", response_model=list[PostResponse])
async def all_posts(db: AsyncSession = Depends(get_db)):
    return await crud.PostCRUD(db).get_all()


@router.get("/posts/{post_id}", response_model=PostResponse)
async def get_post(
    post_id: int,
    db: AsyncSession = Depends(get_db),
):
    post = await crud.PostCRUD(db).get(post_id)
    if not post:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Post not found")
    return post


@router.put("/posts/{post_id}", response_model=PostResponse)
async def update_post(
    post_id: int,
    post: PostUpdate,           # FIX: was PostCreate
    db: AsyncSession = Depends(get_db),
):
    updated = await crud.PostCRUD(db).update(
        post_id, **post.model_dump(exclude_unset=True)
    )
    if not updated:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Post not found")
    return updated


@router.delete("/posts/{post_id}", status_code=status.HTTP_200_OK)
async def delete_post(
    post_id: int,
    db: AsyncSession = Depends(get_db),
):
    if not await crud.PostCRUD(db).delete(post_id):
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Post not found")
    return {"message": "Post deleted"}


# ===========================================================================
# Post Media
# ===========================================================================

@router.post("/media", response_model=PostMediaResponse, status_code=status.HTTP_201_CREATED)
async def add_media(
    media: PostMediaCreate,
    db: AsyncSession = Depends(get_db),
):
    return await crud.PostMediaCRUD(db).create(
        post_id=media.post_id,
        media_url=media.media_url,
        media_type=media.media_type,
        display_order=media.display_order,
        video_url=media.video_url,          # FIX: was hardcoded to None
    )


@router.get("/media", response_model=list[PostMediaResponse])
async def get_media(db: AsyncSession = Depends(get_db)):
    return await crud.PostMediaCRUD(db).get_all()


@router.delete("/media/{media_id}", status_code=status.HTTP_200_OK)
async def delete_media(
    media_id: int,
    db: AsyncSession = Depends(get_db),
):
    if not await crud.PostMediaCRUD(db).delete(media_id):
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Media not found")
    return {"message": "Media deleted"}


# ===========================================================================
# Comments
# ===========================================================================

@router.post("/comments", response_model=CommentResponse, status_code=status.HTTP_201_CREATED)
async def create_comment(
    comment: CommentCreate,
    db: AsyncSession = Depends(get_db),
):
    return await crud.CommentCRUD(db).create(
        user_id=comment.user_id,
        post_id=comment.post_id,
        parent_comment_id=comment.parent_comment_id,
        comment_text=comment.comment_text,
    )


@router.get("/comments", response_model=list[CommentResponse])
async def get_comments(db: AsyncSession = Depends(get_db)):
    return await crud.CommentCRUD(db).get_all()


@router.delete("/comments/{comment_id}", status_code=status.HTTP_200_OK)
async def delete_comment(
    comment_id: int,
    db: AsyncSession = Depends(get_db),
):
    if not await crud.CommentCRUD(db).delete(comment_id):
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Comment not found")
    return {"message": "Comment deleted"}


# ===========================================================================
# Likes
# ===========================================================================

@router.post("/likes", status_code=status.HTTP_201_CREATED)
async def like_post(
    like: LikeCreate,
    db: AsyncSession = Depends(get_db),
):
    await crud.PostLikeCRUD(db).like(
        user_id=like.user_id,
        post_id=like.post_id,
    )
    return {"message": "Post liked"}


@router.delete("/likes/{post_id}", status_code=status.HTTP_200_OK)
async def unlike_post(
    post_id: int,
    like: LikeDelete,
    db: AsyncSession = Depends(get_db),
):
    success = await crud.PostLikeCRUD(db).unlike(
        user_id=like.user_id,
        post_id=post_id,
    )
    if not success:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Like not found")
    return {"message": "Post unliked"}


# ===========================================================================
# Hashtags
# ===========================================================================

@router.post("/hashtags", response_model=HashtagResponse, status_code=status.HTTP_201_CREATED)
async def create_hashtag(
    hashtag: HashtagCreate,
    db: AsyncSession = Depends(get_db),
):
    return await crud.HashtagCRUD(db).create(tag_name=hashtag.tag_name)


@router.get("/hashtags", response_model=list[HashtagResponse])
async def get_hashtags(db: AsyncSession = Depends(get_db)):
    return await crud.HashtagCRUD(db).get_all()


@router.delete("/hashtags/{hashtag_id}", status_code=status.HTTP_200_OK)
async def delete_hashtag(
    hashtag_id: int,
    db: AsyncSession = Depends(get_db),
):
    if not await crud.HashtagCRUD(db).delete(hashtag_id):
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Hashtag not found")
    return {"message": "Hashtag deleted"}


@router.post("/posthashtags", status_code=status.HTTP_201_CREATED)
async def add_post_hashtag(
    relation: PostHashtagCreate,
    db: AsyncSession = Depends(get_db),
):
    await crud.PostHashtagCRUD(db).add_hashtag(relation.post_id, relation.hashtag_id)
    return {"message": "Hashtag added to post"}


# ===========================================================================
# Saved Posts
# ===========================================================================

@router.post("/savedposts", status_code=status.HTTP_201_CREATED)
async def save_post(
    saved: SavedPostCreate,
    db: AsyncSession = Depends(get_db),
):
    await crud.SavedPostCRUD(db).save(saved.user_id, saved.post_id)
    return {"message": "Post saved"}


# ===========================================================================
# Stories
# ===========================================================================

@router.post("/stories", response_model=StoryResponse, status_code=status.HTTP_201_CREATED)
async def create_story(
    story: StoryCreate,
    db: AsyncSession = Depends(get_db),
):
    return await crud.StoryCRUD(db).create(
        user_id=story.user_id,
        media_url=story.media_url,
        media_type=story.media_type,
        expires_at=story.expires_at,
    )


@router.get("/stories", response_model=list[StoryResponse])
async def get_stories(db: AsyncSession = Depends(get_db)):
    return await crud.StoryCRUD(db).get_all()


@router.get("/stories/{story_id}", response_model=StoryResponse)
async def get_story(
    story_id: int,
    db: AsyncSession = Depends(get_db),
):
    story = await crud.StoryCRUD(db).get(story_id)
    if not story:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Story not found")
    return story


@router.delete("/stories/{story_id}", status_code=status.HTTP_200_OK)
async def delete_story(
    story_id: int,
    db: AsyncSession = Depends(get_db),
):
    if not await crud.StoryCRUD(db).delete(story_id):
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Story not found")
    return {"message": "Story deleted"}


@router.post("/storyviews", status_code=status.HTTP_200_OK)
async def view_story(
    view: StoryViewCreate,
    db: AsyncSession = Depends(get_db),
):
    await crud.StoryViewCRUD(db).add_view(view.story_id, view.viewer_id)
    return {"message": "Story viewed"}


# ===========================================================================
# Reels
# ===========================================================================

@router.post("/reels", response_model=ReelResponse, status_code=status.HTTP_201_CREATED)
async def create_reel(
    reel: ReelCreate,
    db: AsyncSession = Depends(get_db),
):
    return await crud.ReelCRUD(db).create(
        user_id=reel.user_id,
        caption=reel.caption,
        video_url=reel.video_url,
        thumbnail_url=reel.thumbnail_url,
        duration_seconds=reel.duration_seconds,
        views=0,
    )


@router.get("/reels", response_model=list[ReelResponse])
async def get_reels(db: AsyncSession = Depends(get_db)):
    return await crud.ReelCRUD(db).get_all()


@router.get("/reels/{reel_id}", response_model=ReelResponse)
async def get_reel(
    reel_id: int,
    db: AsyncSession = Depends(get_db),
):
    reel = await crud.ReelCRUD(db).get(reel_id)
    if not reel:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Reel not found")
    return reel


@router.put("/reels/{reel_id}", response_model=ReelResponse)
async def update_reel(
    reel_id: int,
    reel: ReelUpdate,               # FIX: was ReelCreate
    db: AsyncSession = Depends(get_db),
):
    updated = await crud.ReelCRUD(db).update(
        reel_id, **reel.model_dump(exclude_unset=True)
    )
    if not updated:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Reel not found")
    return updated


@router.delete("/reels/{reel_id}", status_code=status.HTTP_200_OK)
async def delete_reel(
    reel_id: int,
    db: AsyncSession = Depends(get_db),
):
    if not await crud.ReelCRUD(db).delete(reel_id):
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Reel not found")
    return {"message": "Reel deleted"}


# ===========================================================================
# Reel Comments
# ===========================================================================

@router.post("/reelcomments", response_model=ReelCommentResponse, status_code=status.HTTP_201_CREATED)
async def create_reel_comment(
    comment: ReelCommentCreate,
    db: AsyncSession = Depends(get_db),
):
    return await crud.ReelCommentCRUD(db).create(
        reel_id=comment.reel_id,
        user_id=comment.user_id,
        comment_text=comment.comment_text,
    )


@router.get("/reelcomments", response_model=list[ReelCommentResponse])
async def get_reel_comments(db: AsyncSession = Depends(get_db)):
    return await crud.ReelCommentCRUD(db).get_all()


@router.delete("/reelcomments/{comment_id}", status_code=status.HTTP_200_OK)
async def delete_reel_comment(
    comment_id: int,
    db: AsyncSession = Depends(get_db),
):
    if not await crud.ReelCommentCRUD(db).delete(comment_id):
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Reel comment not found")
    return {"message": "Reel comment deleted"}


# ===========================================================================
# Notifications
# ===========================================================================

@router.post("/notifications", response_model=NotificationResponse, status_code=status.HTTP_201_CREATED)
async def create_notification(
    notification: NotificationCreate,
    db: AsyncSession = Depends(get_db),
):
    return await crud.NotificationCRUD(db).create(
        actor_id=notification.actor_id,
        receiver_id=notification.receiver_id,
        notification_type=notification.notification_type,
        reference_id=notification.reference_id,
        is_read=False,
    )


@router.get("/notifications", response_model=list[NotificationResponse])
async def get_notifications(
    db: AsyncSession = Depends(get_db),
):
    return await crud.NotificationCRUD(db).get_all()


@router.get("/notifications/{notification_id}", response_model=NotificationResponse)
async def get_notification(
    notification_id: int,
    db: AsyncSession = Depends(get_db),
):
    notification = await crud.NotificationCRUD(db).get(notification_id)
    if not notification:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Notification not found")
    return notification


@router.put("/notifications/{notification_id}", response_model=NotificationResponse)
async def mark_notification_read(
    notification_id: int,
    db: AsyncSession = Depends(get_db),
):
    updated = await crud.NotificationCRUD(db).update(notification_id, is_read=True)
    if not updated:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Notification not found")
    return updated


@router.delete("/notifications/{notification_id}", status_code=status.HTTP_200_OK)
async def delete_notification(
    notification_id: int,
    db: AsyncSession = Depends(get_db),
):
    if not await crud.NotificationCRUD(db).delete(notification_id):
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Notification not found")
    return {"message": "Notification deleted"}


# ===========================================================================
# Conversations / Messages
# ===========================================================================

@router.post(
    "/conversations",
    response_model=ConversationResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_conversation(
    conversation: ConversationCreate,
    db: AsyncSession = Depends(get_db),
):
    if conversation.participant_one_id == conversation.participant_two_id:
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST,
            "Conversation participants must be different users",
        )

    user_crud = crud.UserCRUD(db)
    if not await user_crud.get(conversation.participant_one_id):
        raise HTTPException(status.HTTP_404_NOT_FOUND, "First participant not found")
    if not await user_crud.get(conversation.participant_two_id):
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Second participant not found")

    conversation_crud = crud.ConversationCRUD(db)
    existing = await conversation_crud.get_between_users(
        conversation.participant_one_id,
        conversation.participant_two_id,
    )
    if existing:
        return existing

    return await conversation_crud.create(
        participant_one_id=conversation.participant_one_id,
        participant_two_id=conversation.participant_two_id,
        seen=conversation.seen,
    )


@router.get("/conversations", response_model=list[ConversationResponse])
async def get_conversations(
    user_id: int | None = None,
    db: AsyncSession = Depends(get_db),
):
    conversation_crud = crud.ConversationCRUD(db)
    if user_id is not None:
        return await conversation_crud.get_for_user(user_id)
    return await conversation_crud.get_all()


@router.get(
    "/conversations/{conversation_id}",
    response_model=ConversationResponse,
)
async def get_conversation(
    conversation_id: int,
    db: AsyncSession = Depends(get_db),
):
    conversation = await crud.ConversationCRUD(db).get(conversation_id)
    if not conversation:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Conversation not found")
    return conversation


@router.put(
    "/conversations/{conversation_id}",
    response_model=ConversationResponse,
)
async def update_conversation(
    conversation_id: int,
    conversation: ConversationUpdate,
    db: AsyncSession = Depends(get_db),
):
    if conversation.seen is None:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "seen is required")

    updated = await crud.ConversationCRUD(db).update_seen(
        conversation_id,
        seen=conversation.seen,
    )
    if not updated:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Conversation not found")
    return updated


@router.get(
    "/conversations/{conversation_id}/messages",
    response_model=list[MessageResponse],
)
async def get_conversation_messages(
    conversation_id: int,
    db: AsyncSession = Depends(get_db),
):
    conversation = await crud.ConversationCRUD(db).get(conversation_id)
    if not conversation:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Conversation not found")
    await crud.ConversationCRUD(db).update_seen(conversation_id, seen=True)
    return await crud.MessageCRUD(db).get_by_conversation(conversation_id)


@router.post(
    "/conversations/{conversation_id}/messages",
    response_model=MessageResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_message(
    conversation_id: int,
    message: MessageCreate,
    db: AsyncSession = Depends(get_db),
):
    if conversation_id != message.conversation_id:
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST,
            "Conversation ID in path and body must match",
        )
    conversation = await crud.ConversationCRUD(db).get(conversation_id)
    if not conversation:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Conversation not found")
    if message.sender_id not in {
        conversation.participant_one_id,
        conversation.participant_two_id,
    } or message.receiver_id not in {
        conversation.participant_one_id,
        conversation.participant_two_id,
    }:
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST,
            "Message sender and receiver must belong to this conversation",
        )

    created_message = await crud.MessageCRUD(db).create(
        conversation_id=message.conversation_id,
        sender_id=message.sender_id,
        receiver_id=message.receiver_id,
        content=message.content,
    )
    await crud.ConversationCRUD(db).update_seen(conversation_id, seen=False)
    return created_message


@router.get(
    "/messages/{message_id}",
    response_model=MessageResponse,
)
async def get_message(
    message_id: int,
    db: AsyncSession = Depends(get_db),
):
    message_obj = await crud.MessageCRUD(db).get(message_id)
    if not message_obj:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Message not found")
    return message_obj


# ===========================================================================
# Roles
# ===========================================================================

@router.post("/roles", response_model=UserRoleResponse, status_code=status.HTTP_201_CREATED)
async def create_role(
    role: UserRoleCreate,
    db: AsyncSession = Depends(get_db),
):
    return await crud.UserRoleCRUD(db).create(
        role_name=role.role_name,
        description=role.description,
    )


@router.get("/roles", response_model=list[UserRoleResponse])
async def get_roles(db: AsyncSession = Depends(get_db)):
    return await crud.UserRoleCRUD(db).get_all()


@router.get("/roles/{role_id}", response_model=UserRoleResponse)
async def get_role(
    role_id: int,
    db: AsyncSession = Depends(get_db),
):
    role = await crud.UserRoleCRUD(db).get(role_id)
    if not role:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Role not found")
    return role


@router.put("/roles/{role_id}", response_model=UserRoleResponse)
async def update_role(
    role_id: int,
    role: UserRoleCreate,
    db: AsyncSession = Depends(get_db),
):
    updated = await crud.UserRoleCRUD(db).update(
        role_id,
        role_name=role.role_name,
        description=role.description,
    )
    if not updated:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Role not found")
    return updated


@router.delete("/roles/{role_id}", status_code=status.HTTP_200_OK)
async def delete_role(
    role_id: int,
    db: AsyncSession = Depends(get_db),
):
    if not await crud.UserRoleCRUD(db).delete(role_id):
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Role not found")
    return {"message": "Role deleted"}
