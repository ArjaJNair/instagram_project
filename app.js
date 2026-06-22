/* ============================================================
   INSTAGRAM FRONTEND — APP LOGIC
   ============================================================ */

// =================== STATE ===================
const APP_STATE = {
  currentUser: null,
  currentPage: 'home',
  createType: null,
  profile: {
    username: 'alex_gram',
    name: 'Alex Johnson',
    bio: '📸 Photographer & Travel enthusiast\n🌍 Kerala → Everywhere\n✨ Capturing moments, one frame at a time',
    avatar: 'avatar_1.png',
    website: 'https://linktr.ee/alexjohnson',
    gender: 'Prefer not to say',
    postsCount: 48,
    followers: 1247,
    following: 389
  },
  ownPosts: [],
  savedPosts: [],
  posts: []
};

const AUTH_STORAGE_KEY = 'instagram_demo_current_user';

function persistCurrentUser() {
  if (APP_STATE.currentUser) {
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(APP_STATE.currentUser));
  }
}

function clearPersistedUser() {
  localStorage.removeItem(AUTH_STORAGE_KEY);
}

function loadPersistedUser() {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch (error) {
    console.warn('Failed to parse persisted user', error);
    return null;
  }
}

function openProfileTab(tab) {
  const btn = document.querySelector(`.profile-tab[data-tab="${tab}"]`);
  if (btn) switchProfileTab(btn, tab);
}

function isPostOwnedByCurrentUser(card) {
  if (!card || !APP_STATE.currentUser) return false;
  const username = card.querySelector('.post-username')?.textContent?.trim();
  return username === APP_STATE.currentUser.username;
}

function clearProfileGrid() {
  const profileGrid = document.getElementById('profile-posts-grid');
  if (profileGrid) profileGrid.innerHTML = '';
}

function renderProfilePosts() {
  const profileGrid = document.getElementById('profile-posts-grid');
  if (!profileGrid) return;

  profileGrid.innerHTML = '';

  if (!APP_STATE.ownPosts.length) {
    profileGrid.innerHTML = `
      <div class="profile-empty">
        <p>No uploads yet. Share a post or reel to display it here.</p>
      </div>
    `;
    return;
  }

  APP_STATE.ownPosts.forEach(content => {
    const thumb = content.image_url || content.video_url || content.avatar || 'avatar_1.png';
    const card = document.createElement('div');
    card.className = 'grid-item';
    card.dataset.postId = content.id;
    card.onclick = () => openPostModal(thumb);
    card.innerHTML = `
      <img src="${thumb}" alt="Post" />
      <div class="grid-hover"><span>❤️ 0</span><span>💬 0</span></div>
    `;
    profileGrid.appendChild(card);
  });
}

const API_BASE_URL = 'http://127.0.0.1:8000';

async function apiFetch(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });
  if (!response.ok) {
    const text = await response.text();
    throw new Error(`${response.status} ${response.statusText}: ${text}`);
  }
  return response.json();
}

async function loadUsersFromBackend() {
  try {
    const users = await apiFetch('/users');
    if (Array.isArray(users) && users.length) {
      USERS = users.map((u) => ({
        id: u.user_id,
        username: u.username,
        name: u.full_name || u.username,
        email: u.email,
        password: 'password',
        role: u.role || 'user',
        status: 'active',
        avatar: u.profile_picture || 'avatar_1.png',
        joined: u.created_at?.split('T')[0] || new Date().toISOString().split('T')[0],
      }));
    }
  } catch (error) {
    console.warn('Unable to load users from backend:', error);
  }
}

// =================== USERS DATABASE ===================
let USERS = [
  {
    id: 1,
    username: 'admin',
    name: 'Admin User',
    email: 'admin@example.com',
    password: 'password',
    role: 'admin',
    status: 'active',
    avatar: 'avatar_1.png',
    joined: '2024-01-10'
  },
  {
    id: 2,
    username: 'alex_gram',
    name: 'Alex Johnson',
    email: 'alex@example.com',
    password: 'password',
    role: 'user',
    status: 'active',
    avatar: 'avatar_1.png',
    joined: '2024-03-14'
  },
  {
    id: 3,
    username: 'sarah_k',
    name: 'Sarah Khan',
    email: 'sarah@example.com',
    password: 'password',
    role: 'user',
    status: 'active',
    avatar: 'avatar_1.png',
    joined: '2024-04-22'
  },
  {
    id: 4,
    username: 'mike_v',
    name: 'Mike Varma',
    email: 'mike@example.com',
    password: 'password',
    role: 'user',
    status: 'suspended',
    avatar: 'avatar_1.png',
    joined: '2024-05-05'
  },
  {
    id: 5,
    username: 'priya_s',
    name: 'Priya Sharma',
    email: 'priya@example.com',
    password: 'password',
    role: 'user',
    status: 'active',
    avatar: 'avatar_1.png',
    joined: '2024-06-01'
  }
];

const DEMO_CREDENTIALS = [
  { username: 'admin', email: 'admin@example.com', password: 'password' },
  { username: 'alex_gram', email: 'alex@example.com', password: 'password' },
  { username: 'sarah_k', email: 'sarah@example.com', password: 'password' }
];

// =================== INIT ===================
document.addEventListener('DOMContentLoaded', () => {
  initApp();
});

async function initApp() {
  await loadUsersFromBackend();
  const persisted = loadPersistedUser();
  if (persisted) {
    const user = USERS.find(u => u.username === persisted.username || u.email === persisted.email);
    if (user) {
      APP_STATE.currentUser = user;
      setLoggedInUser(user);
      navigate('home');
    } else {
      clearPersistedUser();
      showLoginModal();
    }
  } else {
    showLoginModal();
  }

  initBioCounter();
  initCaptionCounter();
  renderUsersTable(USERS);
}

// =================== LOGIN ===================
function showLoginModal(logout = false) {
  if (logout) {
    APP_STATE.currentUser = null;
    clearPersistedUser();
    updateSidebarUser('alex_gram', 'Alex Johnson', 'avatar_1.png');
    updateRightPanel('alex_gram', 'Alex Johnson');
  }

  const passwordInput = document.getElementById('login-password');
  if (passwordInput) passwordInput.value = 'password';
  openModal('login-modal');
}

function quickLogin(email, password) {
  document.getElementById('login-email').value = email;
  document.getElementById('login-password').value = password;
  doLogin();
}

async function doLogin() {
  const loginValue = document.getElementById('login-email').value.trim().toLowerCase();
  const user = USERS.find(
    u => u.email.toLowerCase() === loginValue || u.username.toLowerCase() === loginValue
  );

  if (!user) {
    const fallbackUser = DEMO_CREDENTIALS.find(
      u => u.email.toLowerCase() === loginValue || u.username.toLowerCase() === loginValue
    );

    if (fallbackUser) {
      APP_STATE.currentUser = USERS.find(
        u => u.email.toLowerCase() === fallbackUser.email || u.username.toLowerCase() === fallbackUser.username
      ) || {
        id: Date.now(),
        username: fallbackUser.username,
        name: fallbackUser.username,
        email: fallbackUser.email,
        role: 'user',
        status: 'active',
        avatar: 'avatar_1.png',
        joined: new Date().toISOString().split('T')[0]
      };

      setLoggedInUser(APP_STATE.currentUser);
      closeModal('login-modal');
      showToast(`👋 Welcome back, ${APP_STATE.currentUser.name}!`);
      return;
    }

    showToast('❌ User not found. Try a demo account.');
    return;
  }

  APP_STATE.currentUser = user;
  setLoggedInUser(user);
  closeModal('login-modal');
  showToast(`👋 Welcome back, ${user.name}!`);
}

function setLoggedInUser(user) {
  APP_STATE.currentUser = user;
  persistCurrentUser();

  const sidebar = document.getElementById('sidebar');
  if (user.role === 'admin') {
    sidebar.classList.add('admin-mode');
  } else {
    sidebar.classList.remove('admin-mode');
  }

  if (user.role === 'admin') {
    updateSidebarUser('Admin', 'admin@example.com', 'avatar_1.png');
    updateRightPanel('Admin', 'admin@example.com');
  } else {
    APP_STATE.profile.username = user.username;
    APP_STATE.profile.name = user.name;
    APP_STATE.profile.avatar = user.avatar;
    APP_STATE.profile.postsCount = user.postsCount ?? 0;
    APP_STATE.profile.followers = user.followers ?? 0;
    APP_STATE.profile.following = user.following ?? 0;
    APP_STATE.savedPosts = [];
    APP_STATE.ownPosts = [];
    clearProfileGrid();
    updateSidebarUser(user.username, user.name, user.avatar);
    updateRightPanel(user.username, user.name);
    refreshProfileDisplay();
    renderProfilePosts();
    renderSavedPosts();
  }

  navigate('home');
}


function updateSidebarUser(username, name, avatar) {
  document.getElementById('sidebar-username-label').textContent = username;
  document.getElementById('sidebar-name-label').textContent = name;
  document.getElementById('sidebar-bottom-avatar').src = avatar;
  document.getElementById('sidebar-avatar').src = avatar;
}

function updateRightPanel(username, name) {
  document.getElementById('right-username').textContent = username;
  document.getElementById('right-name').textContent = name;
}

// =================== NAVIGATION ===================
function navigate(page) {
  // Guard: non-admin can't see users page
  if (page === 'users') {
    if (!APP_STATE.currentUser || APP_STATE.currentUser.role !== 'admin') {
      showToast('🚫 Admin access required');
      return;
    }
  }

  // Deactivate all pages
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));

  // Activate target
  const target = document.getElementById('page-' + page);
  if (target) {
    target.classList.add('active');
    APP_STATE.currentPage = page;
  }

  // Update nav items
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  const navBtn = document.getElementById('nav-' + page);
  if (navBtn) navBtn.classList.add('active');

  // Refresh users table on every visit
  if (page === 'users') renderUsersTable(USERS);

  // Scroll to top
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// =================== CREATE FLOW ===================
function openCreateModal() {
  openModal('create-modal');
}

function closeCreateModal(e) {
  if (e.target === e.currentTarget) closeModal('create-modal');
}

function openCreateFlow(type) {
  APP_STATE.createType = type;
  closeModal('create-modal');

  const titleMap = { post: 'Create Post', reel: 'Create Reel', story: 'Create Story' };
  document.getElementById('create-flow-title').textContent = titleMap[type] || 'Create';
  document.getElementById('reel-options').style.display = type === 'reel' ? 'block' : 'none';

  // Reset upload area
  resetUploadZone();
  openModal('create-flow-modal');
}

function closeCreateFlowModal(e) {
  if (e.target === e.currentTarget) closeModal('create-flow-modal');
}

function backToCreate() {
  closeModal('create-flow-modal');
  openCreateModal();
}

function triggerFileUpload() {
  document.getElementById('flow-file-input').click();
}

function dragOver(e) {
  e.preventDefault();
  document.getElementById('upload-zone').classList.add('drag-over');
}

function dragLeave(e) {
  document.getElementById('upload-zone').classList.remove('drag-over');
}

function dropFile(e) {
  e.preventDefault();
  document.getElementById('upload-zone').classList.remove('drag-over');
  const files = e.dataTransfer.files;
  if (files.length) previewFile(files[0]);
}

function handleFlowFileUpload(e) {
  const file = e.target.files[0];
  if (file) previewFile(file);
}

function previewFile(file) {
  const placeholder = document.getElementById('upload-placeholder');
  const previewImg = document.getElementById('upload-preview');
  const previewVid = document.getElementById('upload-video-preview');

  placeholder.style.display = 'none';

  if (file.type.startsWith('image/')) {
    const url = URL.createObjectURL(file);
    previewImg.src = url;
    previewImg.style.display = 'block';
    previewVid.style.display = 'none';
  } else if (file.type.startsWith('video/')) {
    const url = URL.createObjectURL(file);
    previewVid.src = url;
    previewVid.style.display = 'block';
    previewImg.style.display = 'none';
  }
}

function resetUploadZone() {
  document.getElementById('upload-placeholder').style.display = 'flex';
  document.getElementById('upload-preview').style.display = 'none';
  document.getElementById('upload-video-preview').style.display = 'none';
  document.getElementById('post-caption-input').value = '';
  document.getElementById('post-location-input').value = '';
  document.getElementById('flow-file-input').value = '';
  document.getElementById('caption-char-count').textContent = '0 / 2200';
}

async function shareContent() {
  const btn = document.getElementById('share-btn');
  btn.textContent = 'Sharing...';
  btn.disabled = true;
  btn.style.opacity = '0.7';

  const caption = document.getElementById('post-caption-input').value.trim();
  const location = document.getElementById('post-location-input').value.trim();
  const imageElement = document.getElementById('upload-preview');
  const videoElement = document.getElementById('upload-video-preview');
  const image_url = imageElement && imageElement.style.display !== 'none' ? imageElement.src : '';
  const video_url = videoElement && videoElement.style.display !== 'none' ? videoElement.src : '';
  const contentType = APP_STATE.createType || 'post';
  const payload = {
    user_id: APP_STATE.currentUser?.id || 2,
    caption,
    location,
    image_url,
    video_url,
    media_type: image_url ? 'image' : video_url ? 'video' : 'image',
    allow_comments: true,
  };

  const createdContent = {
    id: `post-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    username: APP_STATE.currentUser?.username || APP_STATE.profile.username,
    avatar: APP_STATE.currentUser?.avatar || APP_STATE.profile.avatar,
    location: location || 'Shared just now',
    caption,
    image_url,
    video_url,
    media_type: payload.media_type,
    created_at: new Date().toISOString(),
    type: contentType,
    canDelete: true
  };

  try {
    if (contentType === 'post') {
      await apiFetch('/posts', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    } else if (contentType === 'reel') {
      const reelPayload = {
        user_id: APP_STATE.currentUser?.id || 2,
        caption,
        video_url: video_url,
        thumbnail_url: image_url || APP_STATE.profile.avatar,
        duration_seconds: 15,
      };
      await apiFetch('/reels', {
        method: 'POST',
        body: JSON.stringify(reelPayload),
      });
    } else if (contentType === 'story') {
      const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
      const storyPayload = {
        user_id: APP_STATE.currentUser?.id || 2,
        media_url: image_url || video_url,
        media_type: image_url ? 'image' : 'video',
        expires_at: expiresAt,
      };
      await apiFetch('/stories', {
        method: 'POST',
        body: JSON.stringify(storyPayload),
      });
    } else {
      throw new Error('Unknown content type');
    }

    renderCreatedContent(createdContent);
    closeModal('create-flow-modal');
    showToast('✅ Your content has been shared!');
  } catch (error) {
    console.warn('Share failed:', error);
    renderCreatedContent(createdContent);
    closeModal('create-flow-modal');
    showToast('✅ Your content has been saved locally!');
  } finally {
    btn.textContent = 'Share';
    btn.disabled = false;
    btn.style.opacity = '1';
  }
}

function renderCreatedContent(content) {
  const feed = document.getElementById('posts-feed');
  if (!feed) return;

  if (!APP_STATE.ownPosts.length) {
    clearProfileGrid();
  }

  const locationHtml = content.location ? `<span class="post-location">${content.location}</span>` : '';
  const mediaHtml = content.video_url
    ? `<video class="post-image" src="${content.video_url}" controls muted loop playsinline></video>`
    : content.image_url
      ? `<img class="post-image" src="${content.image_url}" alt="${content.type}"/>`
      : `<div class="post-image post-empty">No media uploaded</div>`;

  const typeBadge = content.type === 'reel' ? '🎬 Reel' : content.type === 'story' ? '📖 Story' : '🖼️ Post';
  const captionText = content.caption ? `<p class="post-caption"><strong>${content.username}</strong> ${content.caption}</p>` : '';

  const deleteButtonHtml = content.canDelete ? `
        <button class="action-btn delete-btn" onclick="deletePost('${content.id}')">
          Delete
        </button>` : '';

  feed.insertAdjacentHTML('afterbegin', `
    <article class="post-card" data-post-id="${content.id}">
      <div class="post-header">
        <div class="post-user">
          <div class="avatar-ring"><img src="${content.avatar}" alt="${content.username}"/></div>
          <div>
            <span class="post-username">${content.username}</span>
            ${locationHtml}
          </div>
        </div>
        <button class="post-more" onclick="togglePostMenu(this)">${typeBadge}</button>
      </div>
      <div class="post-image-wrap">
        ${mediaHtml}
      </div>
      <div class="post-actions">
        <div class="action-left">
          <button class="action-btn like-btn" onclick="toggleLike(this)">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>
          </button>
          <button class="action-btn">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
          </button>
          <button class="action-btn">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
          </button>
          ${deleteButtonHtml}
        </div>
        <button class="action-btn save-btn" onclick="toggleSave(this)">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="19 21 12 16 5 21 5 3 19 3"/></svg>
        </button>
      </div>
      <div class="post-meta">
        <span class="like-count">0 likes</span>
        ${captionText}
        <span class="post-time">Just now</span>
      </div>
    </article>
  `);

  APP_STATE.profile.postsCount = (APP_STATE.profile.postsCount || 0) + 1;
  APP_STATE.ownPosts.unshift(content);
  updateProfileCounts();
  renderProfilePosts();
}

function addCreatedContentToProfileGrid(content) {
  const grid = document.getElementById('profile-posts-grid');
  if (!grid || !content) return;
  const thumb = content.image_url || content.video_url || content.avatar || 'avatar_1.png';
  const card = document.createElement('div');
  card.className = 'grid-item';
  card.dataset.postId = content.id;
  card.onclick = () => openPostModal(thumb);
  card.innerHTML = `
    <img src="${thumb}" alt="Post" />
    <div class="grid-hover"><span>❤️ 0</span><span>💬 0</span></div>
  `;
  grid.insertAdjacentElement('afterbegin', card);
}

function updateProfileCounts() {
  const p = APP_STATE.profile;
  if (p.postsCount != null) {
    document.getElementById('profile-posts-count').textContent = p.postsCount.toLocaleString();
  }
  if (p.followers != null) {
    document.getElementById('profile-followers-count').textContent = p.followers.toLocaleString();
  }
  if (p.following != null) {
    document.getElementById('profile-following-count').textContent = p.following.toLocaleString();
  }
}

function deletePost(postId) {
  const feedCard = document.querySelector(`.post-card[data-post-id="${postId}"]`);
  if (feedCard) feedCard.remove();

  const profileGrid = document.getElementById('profile-posts-grid');
  if (profileGrid) {
    const profileCard = profileGrid.querySelector(`.grid-item[data-post-id="${postId}"]`);
    if (profileCard) profileCard.remove();
  }

  hidePostMenu();
  APP_STATE.ownPosts = APP_STATE.ownPosts.filter(id => id !== postId);
  APP_STATE.profile.postsCount = Math.max((APP_STATE.profile.postsCount || 0) - 1, 0);
  updateProfileCounts();

  APP_STATE.savedPosts = APP_STATE.savedPosts.filter(p => p.id !== postId);
  renderSavedPosts();
  showToast('🗑️ Your post has been deleted.');
}

function getPostDataFromCard(card) {
  if (!card) return null;
  const username = card.querySelector('.post-username')?.textContent || APP_STATE.profile.username;
  const imageElement = card.querySelector('.post-image');
  const videoElement = card.querySelector('video');
  const captionText = card.querySelector('.post-caption')?.textContent || '';
  const timeText = card.querySelector('.post-time')?.textContent || '';
  let id = card.dataset.savedId;
  if (!id) {
    id = `saved-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    card.dataset.savedId = id;
  }
  return {
    id,
    username,
    image_url: imageElement?.src || '',
    video_url: videoElement?.src || '',
    caption: captionText,
    time: timeText
  };
}

function renderSavedPosts() {
  const section = document.getElementById('saved-posts-section');
  const grid = document.getElementById('saved-grid');
  const countText = document.getElementById('saved-count-text');
  const profileGrid = document.getElementById('profile-posts-grid');
  if (!section || !grid || !countText) return;

  if (!APP_STATE.savedPosts.length) {
    section.style.display = 'none';
    countText.textContent = "You haven't saved any posts yet.";
    grid.innerHTML = '';
    if (profileGrid) profileGrid.style.display = '';
    return;
  }

  section.style.display = 'block';
  if (profileGrid) profileGrid.style.display = 'none';
  countText.textContent = `${APP_STATE.savedPosts.length} saved ${APP_STATE.savedPosts.length === 1 ? 'post' : 'posts'}`;
  grid.innerHTML = '';

  APP_STATE.savedPosts.forEach(saved => {
    const card = document.createElement('div');
    card.className = 'saved-card';
    const thumb = saved.image_url || saved.video_url || 'avatar_1.png';
    const mediaHtml = saved.video_url
      ? `<video src="${saved.video_url}" muted playsinline></video>`
      : `<img src="${thumb}" alt="Saved post" />`;
    card.innerHTML = `
      <div class="saved-card-media">${mediaHtml}</div>
      <div class="saved-card-info">
        <div class="saved-card-title">${saved.username}</div>
        <div class="saved-card-meta">${saved.caption || 'Saved from feed'}</div>
      </div>
      <button class="saved-card-remove" onclick="removeSavedPost('${saved.id}')" type="button">Remove</button>
    `;
    grid.appendChild(card);
  });
}

function removeSavedPost(savedId) {
  APP_STATE.savedPosts = APP_STATE.savedPosts.filter(p => p.id !== savedId);
  const feedCards = document.querySelectorAll('.post-card');
  feedCards.forEach(card => {
    if (card.dataset.savedId === savedId) {
      const saveBtn = card.querySelector('.save-btn');
      if (saveBtn) saveBtn.classList.remove('saved');
    }
  });
  renderSavedPosts();
}

// =================== PROFILE ===================
function openEditProfile() {
  const p = APP_STATE.profile;
  document.getElementById('edit-name-input').value = p.name;
  document.getElementById('edit-username-input').value = p.username;
  document.getElementById('edit-bio-input').value = p.bio;
  document.getElementById('edit-website-input').value = p.website || '';
  document.getElementById('edit-avatar-preview').src = p.avatar;
  document.getElementById('edit-avatar-username').textContent = p.username;
  updateBioCounter();
  openModal('edit-profile-modal');
}

function closeEditProfileModal(e) {
  if (e.target === e.currentTarget) closeModal('edit-profile-modal');
}

function saveProfile() {
  const name = document.getElementById('edit-name-input').value.trim();
  const username = document.getElementById('edit-username-input').value.trim();
  const bio = document.getElementById('edit-bio-input').value.trim();
  const website = document.getElementById('edit-website-input').value.trim();

  if (!name || !username) {
    showToast('⚠️ Name and username are required.');
    return;
  }

  APP_STATE.profile.name = name;
  APP_STATE.profile.username = username;
  APP_STATE.profile.bio = bio;
  APP_STATE.profile.website = website;

  refreshProfileDisplay();
  updateSidebarUser(username, name, APP_STATE.profile.avatar);
  updateRightPanel(username, name);

  closeModal('edit-profile-modal');
  showToast('✅ Profile updated successfully!');
}

function refreshProfileDisplay() {
  const p = APP_STATE.profile;
  document.getElementById('display-username').textContent = p.username;
  document.getElementById('display-name').textContent = p.name;
  document.getElementById('display-bio').innerHTML = p.bio.replace(/\n/g, '<br>');
  document.getElementById('profile-avatar-img').src = p.avatar;
  document.getElementById('right-username').textContent = p.username;
  document.getElementById('right-name').textContent = p.name;
  document.getElementById('profile-posts-count').textContent = (p.postsCount || 0).toLocaleString();
  document.getElementById('profile-followers-count').textContent = (p.followers || 0).toLocaleString();
  document.getElementById('profile-following-count').textContent = (p.following || 0).toLocaleString();
}

function triggerAvatarUpload() {
  document.getElementById('avatar-upload').click();
}

function handleAvatarUpload(e) {
  const file = e.target.files[0];
  if (!file) return;
  const url = URL.createObjectURL(file);
  APP_STATE.profile.avatar = url;
  document.getElementById('profile-avatar-img').src = url;
  document.getElementById('edit-avatar-preview').src = url;
  document.getElementById('sidebar-avatar').src = url;
  document.getElementById('sidebar-bottom-avatar').src = url;
  showToast('📸 Profile picture updated!');
}

function switchProfileTab(btn, tab) {
  document.querySelectorAll('.profile-tab').forEach(t => t.classList.remove('active'));
  btn.classList.add('active');

  const savedSection = document.getElementById('saved-posts-section');
  const profileGrid = document.getElementById('profile-posts-grid');

  if (tab === 'saved') {
    if (profileGrid) profileGrid.style.display = 'none';
    renderSavedPosts();
    return;
  }

  if (savedSection) savedSection.style.display = 'none';
  if (profileGrid) {
    profileGrid.style.display = '';
    renderProfilePosts();
  }

  if (tab !== 'posts') {
    showToast(`📂 ${tab.charAt(0).toUpperCase() + tab.slice(1)} tab selected`);
  }
}

function openPostModal(src) {
  // Simple lightbox - reuse reel viewer
  document.getElementById('reel-viewer-img').src = src;
  document.getElementById('reel-viewer-img').style.objectFit = 'contain';
  document.getElementById('reel-viewer-username').textContent = APP_STATE.profile.username;
  document.getElementById('reel-viewer-caption').textContent = '';
  document.getElementById('reel-viewer-likes').textContent = '';
  openModal('reel-viewer-modal');
}

// =================== USERS MANAGEMENT ===================
function renderUsersTable(users) {
  const tbody = document.getElementById('users-tbody');
  if (!tbody) return;

  tbody.innerHTML = '';

  users.forEach(u => {
    const tr = document.createElement('tr');
    tr.setAttribute('data-id', u.id);
    tr.innerHTML = `
      <td>
        <div class="user-cell">
          <img src="${u.avatar}" alt="${u.username}"/>
          <div class="user-cell-info">
            <span class="username">${u.username}</span>
            <span class="fullname">${u.name}</span>
          </div>
        </div>
      </td>
      <td>${u.email}</td>
      <td><span class="role-badge ${u.role === 'admin' ? 'role-admin' : 'role-user'}">${u.role.charAt(0).toUpperCase() + u.role.slice(1)}</span></td>
      <td><span class="status-badge status-${u.status}">${u.status.charAt(0).toUpperCase() + u.status.slice(1)}</span></td>
      <td>${formatDate(u.joined)}</td>
      <td>
        <div class="table-actions">
          <button class="action-icon-btn" title="Edit" onclick="openEditUser(${u.id})">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
          </button>
          <button class="action-icon-btn danger" title="Delete" onclick="confirmDeleteUser(${u.id})">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>
          </button>
        </div>
      </td>
    `;
    tbody.appendChild(tr);
  });

  updateUserStats(users);
}

function updateUserStats(users) {
  document.getElementById('total-users-count').textContent = users.length;
  document.getElementById('active-users-count').textContent = users.filter(u => u.status === 'active').length;
  document.getElementById('admin-users-count').textContent = users.filter(u => u.role === 'admin').length;
  document.getElementById('suspended-users-count').textContent = users.filter(u => u.status === 'suspended').length;
}

function filterUsers(q) {
  const lower = q.toLowerCase();
  const filtered = USERS.filter(u =>
    u.username.toLowerCase().includes(lower) ||
    u.name.toLowerCase().includes(lower) ||
    u.email.toLowerCase().includes(lower)
  );
  renderUsersTable(filtered);
}

function openEditUser(id) {
  const user = USERS.find(u => u.id === id);
  if (!user) return;

  document.getElementById('edit-user-id').value = id;
  document.getElementById('eu-name').value = user.name;
  document.getElementById('eu-username').value = user.username;
  document.getElementById('eu-email').value = user.email;
  document.getElementById('eu-role').value = user.role;
  document.getElementById('eu-status').value = user.status;

  openModal('edit-user-modal');
}

function closeEditUserModal(e) {
  if (e.target === e.currentTarget) closeModal('edit-user-modal');
}

function saveUserEdit() {
  const id = parseInt(document.getElementById('edit-user-id').value);
  const user = USERS.find(u => u.id === id);
  if (!user) return;

  user.name = document.getElementById('eu-name').value.trim();
  user.username = document.getElementById('eu-username').value.trim();
  user.email = document.getElementById('eu-email').value.trim();
  user.role = document.getElementById('eu-role').value;
  user.status = document.getElementById('eu-status').value;

  renderUsersTable(USERS);
  closeModal('edit-user-modal');
  showToast('✅ User updated successfully!');
}

function confirmDeleteUser(id) {
  const user = USERS.find(u => u.id === id);
  if (!user) return;

  // Don't allow deleting admin@example.com
  if (user.email === 'admin@example.com') {
    showToast('🚫 Cannot delete admin account.');
    return;
  }

  // Don't allow deleting yourself
  if (APP_STATE.currentUser && user.id === APP_STATE.currentUser.id) {
    showToast('🚫 Cannot delete your own account.');
    return;
  }

  if (confirm(`Delete user "${user.name}"? This cannot be undone.`)) {
    USERS = USERS.filter(u => u.id !== id);
    renderUsersTable(USERS);
    showToast(`🗑️ User "${user.name}" deleted.`);
  }
}

function openAddUserModal() {
  document.getElementById('au-name').value = '';
  document.getElementById('au-username').value = '';
  document.getElementById('au-email').value = '';
  document.getElementById('au-role').value = 'user';
  openModal('add-user-modal');
}

function closeAddUserModal(e) {
  if (e.target === e.currentTarget) closeModal('add-user-modal');
}

async function addNewUser() {
  const name = document.getElementById('au-name').value.trim();
  const username = document.getElementById('au-username').value.trim();
  const email = document.getElementById('au-email').value.trim();
  const role = document.getElementById('au-role').value;

  if (!name || !username || !email) {
    showToast('⚠️ Please fill all required fields.');
    return;
  }

  if (USERS.some(u => u.email === email)) {
    showToast('⚠️ Email already exists.');
    return;
  }

  const payload = {
    username,
    email,
    password: 'DemoPass123!',
    full_name: name,
    bio: '',
    profile_picture: 'avatar_1.png',
  };

  try {
    const createdUser = await apiFetch('/users', {
      method: 'POST',
      body: JSON.stringify(payload),
    });

    const newUser = {
      id: createdUser.user_id,
      username: createdUser.username,
      name: createdUser.full_name || createdUser.username,
      email: createdUser.email,
      role: 'user',
      status: 'active',
      avatar: createdUser.profile_picture || 'avatar_1.png',
      joined: createdUser.created_at?.split('T')[0] || new Date().toISOString().split('T')[0],
    };

    USERS.push(newUser);
    renderUsersTable(USERS);
    closeModal('add-user-modal');
    showToast(`✅ User "${name}" added successfully!`);
  } catch (error) {
    console.error('Create user failed:', error);
    showToast('⚠️ Unable to create user on backend.');
  }
}

// =================== POST INTERACTIONS ===================
function toggleLike(btn) {
  btn.classList.toggle('liked');
  const icon = btn.querySelector('svg');
  if (btn.classList.contains('liked')) {
    icon.style.fill = '#ed4956';
    icon.style.stroke = '#ed4956';
    icon.style.animation = 'likeAnim 0.3s ease';
  } else {
    icon.style.fill = 'none';
    icon.style.stroke = 'currentColor';
    icon.style.animation = '';
  }

  // Update like count
  const meta = btn.closest('.post-card')?.querySelector('.like-count');
  if (meta) {
    const match = meta.textContent.match(/[\d,]+/);
    if (match) {
      let count = parseInt(match[0].replace(/,/g, ''));
      count += btn.classList.contains('liked') ? 1 : -1;
      meta.textContent = count.toLocaleString() + ' likes';
    }
  }
}

function toggleSave(btn) {
  const isSaving = !btn.classList.contains('saved');
  btn.classList.toggle('saved', isSaving);
  const card = btn.closest('.post-card');
  const post = getPostDataFromCard(card);
  if (!post) {
    showToast(isSaving ? '🔖 Saved to collection!' : '🔖 Removed from saved');
    return;
  }

  if (isSaving) {
    if (!APP_STATE.savedPosts.some(p => p.id === post.id)) {
      APP_STATE.savedPosts.unshift(post);
    }
    showToast('🔖 Saved to collection!');
  } else {
    APP_STATE.savedPosts = APP_STATE.savedPosts.filter(p => p.id !== post.id);
    showToast('🔖 Removed from saved');
  }

  renderSavedPosts();
}

function toggleFollow(btn) {
  const following = btn.textContent.trim() === 'Following';
  btn.textContent = following ? 'Follow' : 'Following';
  btn.classList.toggle('following', !following);

  APP_STATE.profile.following = APP_STATE.profile.following || 0;
  APP_STATE.profile.following += following ? -1 : 1;
  if (APP_STATE.profile.following < 0) APP_STATE.profile.following = 0;
  updateProfileCounts();

  showToast(following ? 'Unfollowed' : '✅ Following!');
}

let activePostMenu = null;

function togglePostMenu(btn) {
  const card = btn.closest('.post-card');
  const menu = document.getElementById('post-menu');
  if (!card || !menu) return;

  const postId = card.dataset.postId;
  const isOwnPost = isPostOwnedByCurrentUser(card);
  const rect = btn.getBoundingClientRect();

  if (activePostMenu === postId) {
    hidePostMenu();
    return;
  }

  menu.innerHTML = `
    <button class="post-menu-item" type="button" ${isOwnPost ? '' : 'disabled'} onclick="deletePost('${postId}')">Delete post</button>
  `;
  menu.style.display = 'block';
  menu.style.top = `${rect.bottom + window.scrollY + 8}px`;
  menu.style.left = `${Math.max(rect.left + window.scrollX - 120, 16)}px`;
  activePostMenu = postId;
}

function hidePostMenu() {
  const menu = document.getElementById('post-menu');
  if (!menu) return;
  menu.style.display = 'none';
  activePostMenu = null;
}

document.addEventListener('click', (e) => {
  const menu = document.getElementById('post-menu');
  if (!menu) return;
  if (e.target.closest('.post-more') || e.target.closest('#post-menu')) return;
  hidePostMenu();
});

window.addEventListener('resize', hidePostMenu);
window.addEventListener('scroll', hidePostMenu, true);

// =================== REEL VIEWER ===================
function openReelPlayer(card, username, caption, likes) {
  const img = card.querySelector('img');
  document.getElementById('reel-viewer-img').src = img.src;
  document.getElementById('reel-viewer-img').style.objectFit = 'cover';
  document.getElementById('reel-viewer-username').textContent = username;
  document.getElementById('reel-viewer-caption').textContent = caption;
  document.getElementById('reel-viewer-likes').textContent = likes;
  openModal('reel-viewer-modal');
}

function closeReelViewer(e) {
  if (e.target === e.currentTarget) closeModal('reel-viewer-modal');
}

function toggleReelLike(btn) {
  btn.classList.toggle('liked');
  const svg = btn.querySelector('svg');
  if (btn.classList.contains('liked')) {
    svg.style.fill = '#ed4956';
    svg.style.stroke = '#ed4956';
  } else {
    svg.style.fill = 'none';
    svg.style.stroke = 'white';
  }
}

// =================== MODAL HELPERS ===================
function openModal(id) {
  const el = document.getElementById(id);
  if (el) {
    el.style.display = 'flex';
    // Force reflow
    el.offsetHeight;
    el.classList.add('open');
    document.body.style.overflow = 'hidden';
  }
}

function closeModal(id) {
  const el = document.getElementById(id);
  if (el) {
    el.classList.remove('open');
    setTimeout(() => {
      el.style.display = 'none';
      if (!document.querySelector('.modal-overlay.open')) {
        document.body.style.overflow = '';
      }
    }, 200);
  }
}

// =================== TOAST ===================
let toastTimer = null;
function showToast(msg) {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2800);
}

// =================== CHAR COUNTERS ===================
function initCaptionCounter() {
  const ta = document.getElementById('post-caption-input');
  const counter = document.getElementById('caption-char-count');
  if (ta && counter) {
    ta.addEventListener('input', () => {
      counter.textContent = `${ta.value.length} / 2200`;
    });
  }
}

function initBioCounter() {
  const ta = document.getElementById('edit-bio-input');
  const counter = document.getElementById('bio-char-count');
  if (ta && counter) {
    ta.addEventListener('input', () => {
      counter.textContent = `${ta.value.length} / 150`;
    });
  }
}

function updateBioCounter() {
  const ta = document.getElementById('edit-bio-input');
  const counter = document.getElementById('bio-char-count');
  if (ta && counter) counter.textContent = `${ta.value.length} / 150`;
}

// =================== UTILITIES ===================
function formatDate(dateStr) {
  if (!dateStr) return '—';
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

// Close modals on Escape key
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    ['create-flow-modal', 'create-modal', 'edit-profile-modal', 'edit-user-modal', 'add-user-modal', 'reel-viewer-modal'].forEach(id => {
      const el = document.getElementById(id);
      if (el && el.classList.contains('open')) closeModal(id);
    });
  }
});
