const API_BASE_URL = 'http://127.0.0.1:8001';
const AUTH_STORAGE_KEY = 'instagram_demo_current_user';

const USER_AVATARS = {
  admin: 'avatar_admin.png',
  ArjaJNair: 'avatar_arja.png',
  sarah_k: 'avatar_sarah.png',
  mike_v: 'avatar_mike.png',
  priya_s: 'avatar_priya.png',
  john_d: 'avatar_john.png',
  ravi_m: 'avatar_ravi.png',
  nina_art: 'avatar_nina.png',
  travel_raj: 'avatar_travel.png',
};

const DEMO_USERS = [
  { id: 1, username: 'admin', name: 'Admin User', email: 'admin@example.com', password: 'password', role: 'admin', status: 'active', avatar: USER_AVATARS.admin, joined: '2024-01-10' },
  { id: 2, username: 'ArjaJNair', name: 'Arjaa', email: 'alex@example.com', password: 'password', role: 'user', status: 'active', avatar: USER_AVATARS.ArjaJNair, joined: '2024-03-14' },
  { id: 3, username: 'sarah_k', name: 'Sarah Khan', email: 'sarah@example.com', password: 'password', role: 'user', status: 'active', avatar: USER_AVATARS.sarah_k, joined: '2024-04-22' },
  { id: 4, username: 'mike_v', name: 'Mike Varma', email: 'mike@example.com', password: 'password', role: 'user', status: 'active', avatar: USER_AVATARS.mike_v, joined: '2024-05-05' },
  { id: 5, username: 'priya_s', name: 'Priya Sharma', email: 'priya@example.com', password: 'password', role: 'user', status: 'active', avatar: USER_AVATARS.priya_s, joined: '2024-06-01' },
  { id: 6, username: 'john_d', name: 'John Dsouza', email: 'john@example.com', password: 'password', role: 'user', status: 'active', avatar: USER_AVATARS.john_d, joined: '2024-06-12' },
  { id: 7, username: 'ravi_m', name: 'Ravi Menon', email: 'ravi@example.com', password: 'password', role: 'user', status: 'active', avatar: USER_AVATARS.ravi_m, joined: '2024-07-03' },
  { id: 8, username: 'nina_art', name: 'Nina Art', email: 'nina@example.com', password: 'password', role: 'user', status: 'active', avatar: USER_AVATARS.nina_art, joined: '2024-07-15' },
  { id: 9, username: 'travel_raj', name: 'Travel Raj', email: 'travel@example.com', password: 'password', role: 'user', status: 'active', avatar: USER_AVATARS.travel_raj, joined: '2024-08-02' },
];

let USERS = DEMO_USERS.map((user) => ({ ...user }));

const FEATURED_REELS = [
  { id: 'featured-reel-1', username: 'priya_s', avatar: USER_AVATARS.priya_s, caption: 'Beach life is the best life #Travel #Reels', image_url: 'reel_thumb_2.png', video_url: '', likes: '28.9K', type: 'reel', location: 'Kovalam Beach' },
];

const APP_STATE = {
  currentUser: null,
  currentPage: 'home',
  createType: null,
  profile: {
    username: 'ArjaJNair',
    name: 'Arjaa',
    bio: 'Photographer & travel enthusiast\nKerala to everywhere\nCapturing moments, one frame at a time',
    avatar: USER_AVATARS.ArjaJNair,
    website: 'https://linktr.ee/arjajnair',
    postsCount: 0,
    followers: 0,
    following: 0,
  },
  ownPosts: [],
  savedPosts: [],
  conversations: [],
  activeConversation: null,
  activeConversationUser: null,
  activeMessages: [],
};

document.addEventListener('DOMContentLoaded', initApp);

async function apiFetch(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  if (!response.ok) {
    const text = await response.text();
    throw new Error(`${response.status} ${response.statusText}: ${text}`);
  }
  return response.json();
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function avatarForUsername(username) {
  return USER_AVATARS[username] || 'avatar_1.png';
}

function persistCurrentUser() {
  if (APP_STATE.currentUser) {
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(APP_STATE.currentUser));
  }
}

function loadPersistedUser() {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function clearPersistedUser() {
  localStorage.removeItem(AUTH_STORAGE_KEY);
}

async function loadUsersFromBackend() {
  try {
    const backendUsers = await apiFetch('/users');
    const mapped = backendUsers.map((u) => ({
      id: u.user_id,
      username: u.username,
      name: u.full_name || u.username,
      email: u.email,
      password: 'password',
      role: u.role || 'user',
      status: 'active',
      avatar: u.profile_picture || avatarForUsername(u.username),
      joined: u.created_at?.split('T')[0] || new Date().toISOString().split('T')[0],
    }));
    const byUsername = new Map(DEMO_USERS.map((u) => [u.username, { ...u }]));
    mapped.forEach((u) => byUsername.set(u.username, { ...(byUsername.get(u.username) || {}), ...u }));
    USERS = Array.from(byUsername.values());
  } catch (error) {
    console.warn('Unable to load users from backend:', error);
  }
}

async function initApp() {
  await loadUsersFromBackend();
  const persisted = loadPersistedUser();
  const initialUser = USERS.find((u) => persisted && (u.username === persisted.username || u.email === persisted.email))
    || USERS.find((u) => u.username === 'ArjaJNair')
    || USERS[1];
  setLoggedInUser(initialUser);
  initBioCounter();
  initCaptionCounter();
  renderUsersTable(USERS);
}

function showLoginModal(logout = false) {
  if (logout) {
    APP_STATE.currentUser = null;
    clearPersistedUser();
    updateSidebarUser('ArjaJNair', 'Arjaa', USER_AVATARS.ArjaJNair);
    updateRightPanel('ArjaJNair', 'Arjaa');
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

function doLogin() {
  const loginValue = document.getElementById('login-email').value.trim().toLowerCase();
  const user = USERS.find((u) => u.email.toLowerCase() === loginValue || u.username.toLowerCase() === loginValue);
  if (!user) {
    showToast('User not found. Try a demo account.');
    return;
  }
  setLoggedInUser(user);
  closeModal('login-modal');
  showToast(`Welcome back, ${user.name}`);
}

function setLoggedInUser(user) {
  APP_STATE.currentUser = user;
  persistCurrentUser();

  const sidebar = document.getElementById('sidebar');
  if (sidebar) sidebar.classList.toggle('admin-mode', user.role === 'admin');

  if (user.role === 'admin') {
    updateSidebarUser('Admin', 'admin@example.com', USER_AVATARS.admin);
    updateRightPanel('Admin', 'admin@example.com');
  } else {
    APP_STATE.profile.username = user.username;
    APP_STATE.profile.name = user.name;
    APP_STATE.profile.avatar = user.avatar;
    APP_STATE.profile.postsCount = APP_STATE.ownPosts.length;
    updateSidebarUser(user.username, user.name, user.avatar);
    updateRightPanel(user.username, user.name);
    refreshProfileDisplay();
  }

  renderAll();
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
  const rightAvatar = document.querySelector('.right-avatar');
  if (rightAvatar) rightAvatar.src = avatarForUsername(username);
}

function navigate(page) {
  if (page === 'users' && (!APP_STATE.currentUser || APP_STATE.currentUser.role !== 'admin')) {
    showToast('Admin access required');
    return;
  }

  document.querySelectorAll('.page').forEach((p) => p.classList.remove('active'));
  const target = document.getElementById(`page-${page}`);
  if (target) {
    target.classList.add('active');
    APP_STATE.currentPage = page;
  }

  document.querySelectorAll('.nav-item').forEach((n) => n.classList.remove('active'));
  const navBtn = document.getElementById(`nav-${page}`);
  if (navBtn) navBtn.classList.add('active');

  if (page === 'users') renderUsersTable(USERS);
  if (page === 'messages') initMessagesPage();
  if (page === 'home') renderHomeFeed();
  if (page === 'explore') renderExplore();
  if (page === 'reels') renderReelsPage();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function renderAll() {
  renderHomeFeed();
  renderExplore();
  renderReelsPage();
  renderProfilePosts();
  renderSavedPosts();
  updateProfileCounts();
}

function renderHomeFeed() {
  const feed = document.getElementById('posts-feed');
  if (!feed) return;
  if (!APP_STATE.ownPosts.length) {
    feed.innerHTML = `
      <div class="empty-feed" id="empty-feed">
        <h2>No posts yet</h2>
        <p>Create a post, reel, or story to add it here.</p>
        <button type="button" onclick="openCreateFlow('post')">Create Post</button>
      </div>`;
    return;
  }
  feed.innerHTML = APP_STATE.ownPosts.map(renderContentCard).join('');
}

function renderContentCard(content) {
  const mediaHtml = content.video_url
    ? `<video class="post-image" src="${content.video_url}" controls muted loop playsinline></video>`
    : content.image_url
      ? `<img class="post-image" src="${content.image_url}" alt="${escapeHtml(content.type)}"/>`
      : `<div class="post-image post-empty">No media uploaded</div>`;
  const captionHtml = content.caption ? `<p class="post-caption"><strong>${escapeHtml(content.username)}</strong> ${escapeHtml(content.caption)}</p>` : '';
  return `
    <article class="post-card" data-post-id="${content.id}">
      <div class="post-header">
        <div class="post-user">
          <div class="avatar-ring"><img src="${content.avatar}" alt="${escapeHtml(content.username)}"/></div>
          <div>
            <span class="post-username">${escapeHtml(content.username)}</span>
            <span class="post-location">${escapeHtml(content.location || 'Shared just now')}</span>
          </div>
        </div>
        <button class="post-more" onclick="togglePostMenu(this)">${content.type === 'reel' ? 'Reel' : content.type === 'story' ? 'Story' : 'Post'}</button>
      </div>
      <div class="post-image-wrap">${mediaHtml}</div>
      <div class="post-actions">
        <div class="action-left">
          <button class="action-btn like-btn" onclick="toggleLike(this)">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>
          </button>
          <button class="action-btn" onclick="showToast('Comments UI is ready for /comments wiring')">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
          </button>
          <button class="action-btn" onclick="openDmWithUsername('${content.username}')">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
          </button>
          <button class="action-btn delete-btn" onclick="deletePost('${content.id}')">Delete</button>
        </div>
        <button class="action-btn save-btn" onclick="toggleSave(this)">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="19 21 12 16 5 21 5 3 19 3"/></svg>
        </button>
      </div>
      <div class="post-meta">
        <span class="like-count">${content.likes || '0'} likes</span>
        ${captionHtml}
        <span class="post-time">Just now</span>
      </div>
    </article>`;
}

function renderExplore() {
  const grid = document.getElementById('explore-grid');
  if (!grid) return;
  const items = APP_STATE.ownPosts.length ? APP_STATE.ownPosts : FEATURED_REELS;
  grid.innerHTML = items.map((content) => {
    const thumb = content.image_url || content.video_url || content.avatar;
    return `<div class="grid-item" onclick="openPostModal('${thumb}')"><img src="${thumb}" alt="${escapeHtml(content.type)}"/><div class="grid-hover"><span>${escapeHtml(content.username)}</span><span>${escapeHtml(content.type)}</span></div></div>`;
  }).join('');
}

function renderReelsPage() {
  const grid = document.getElementById('reels-page-grid');
  if (!grid) return;
  const reels = [...APP_STATE.ownPosts.filter((c) => c.type === 'reel'), ...FEATURED_REELS];
  grid.innerHTML = reels.map((reel) => `
    <div class="reel-card" onclick="openReelPlayer(this, '${escapeHtml(reel.username)}', '${escapeHtml(reel.caption)}', '${escapeHtml(reel.likes || '0')}')">
      <img src="${reel.image_url || reel.avatar}" alt="${escapeHtml(reel.username)} reel"/>
      <div class="reel-overlay">
        <div class="reel-play"><svg width="28" height="28" viewBox="0 0 24 24" fill="white"><polygon points="5 3 19 12 5 21 5 3"/></svg></div>
        <div class="reel-info">
          <div class="reel-user"><img src="${reel.avatar}" alt="${escapeHtml(reel.username)}"/><span>${escapeHtml(reel.username)}</span></div>
          <p class="reel-caption">${escapeHtml(reel.caption)}</p>
          <div class="reel-stats"><span>${escapeHtml(reel.likes || '0')} likes</span></div>
        </div>
      </div>
    </div>`).join('');
}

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
  if (e.dataTransfer.files.length) previewFile(e.dataTransfer.files[0]);
}

function handleFlowFileUpload(e) {
  if (e.target.files[0]) previewFile(e.target.files[0]);
}

function previewFile(file) {
  const placeholder = document.getElementById('upload-placeholder');
  const previewImg = document.getElementById('upload-preview');
  const previewVid = document.getElementById('upload-video-preview');
  placeholder.style.display = 'none';
  const url = URL.createObjectURL(file);
  if (file.type.startsWith('image/')) {
    previewImg.src = url;
    previewImg.style.display = 'block';
    previewVid.style.display = 'none';
  } else if (file.type.startsWith('video/')) {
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

  const caption = document.getElementById('post-caption-input').value.trim();
  const location = document.getElementById('post-location-input').value.trim();
  const imageElement = document.getElementById('upload-preview');
  const videoElement = document.getElementById('upload-video-preview');
  const image_url = imageElement && imageElement.style.display !== 'none' ? imageElement.src : '';
  const video_url = videoElement && videoElement.style.display !== 'none' ? videoElement.src : '';
  const contentType = APP_STATE.createType || 'post';
  let currentUser = APP_STATE.currentUser || USERS.find((u) => u.username === 'ArjaJNair');
  const createdContent = {
    id: `${contentType}-${Date.now()}`,
    username: currentUser.username,
    avatar: currentUser.avatar,
    location: location || 'Shared just now',
    caption,
    image_url,
    video_url,
    media_type: image_url ? 'image' : video_url ? 'video' : 'image',
    created_at: new Date().toISOString(),
    type: contentType,
    canDelete: true,
  };

  try {
    currentUser = await ensureBackendUser(currentUser);
    let savedLocation = 'frontend APP_STATE.ownPosts';
    if (contentType === 'post') {
      const saved = await apiFetch('/posts', {
        method: 'POST',
        body: JSON.stringify({ user_id: currentUser.id, caption, location, image_url, video_url, media_type: createdContent.media_type, allow_comments: true }),
      });
      createdContent.id = saved.post_id || createdContent.id;
      savedLocation = 'backend /posts endpoint, posts table';
    } else if (contentType === 'reel') {
      const saved = await apiFetch('/reels', {
        method: 'POST',
        body: JSON.stringify({ user_id: currentUser.id, caption, video_url, thumbnail_url: image_url || currentUser.avatar, duration_seconds: 15 }),
      });
      createdContent.id = saved.reel_id || createdContent.id;
      createdContent.image_url = image_url || currentUser.avatar;
      savedLocation = 'backend /reels endpoint, reels table';
    } else if (contentType === 'story') {
      const saved = await apiFetch('/stories', {
        method: 'POST',
        body: JSON.stringify({ user_id: currentUser.id, media_url: image_url || video_url, media_type: image_url ? 'image' : 'video', expires_at: new Date(Date.now() + 86400000).toISOString() }),
      });
      createdContent.id = saved.story_id || createdContent.id;
      savedLocation = 'backend /stories endpoint, stories table';
    }
    APP_STATE.ownPosts.unshift(createdContent);
    closeModal('create-flow-modal');
    renderAll();
    showToast(`Saved in ${savedLocation}`);
  } catch (error) {
    console.warn('Share failed:', error);
    APP_STATE.ownPosts.unshift(createdContent);
    closeModal('create-flow-modal');
    renderAll();
    showToast('Backend save failed; saved in frontend APP_STATE.ownPosts only.');
  } finally {
    btn.textContent = 'Share';
    btn.disabled = false;
  }
}

function deletePost(postId) {
  APP_STATE.ownPosts = APP_STATE.ownPosts.filter((post) => String(post.id) !== String(postId));
  APP_STATE.savedPosts = APP_STATE.savedPosts.filter((post) => String(post.id) !== String(postId));
  APP_STATE.profile.postsCount = APP_STATE.ownPosts.length;
  hidePostMenu();
  renderAll();
  showToast('Post removed from the frontend view.');
}

function renderProfilePosts() {
  const grid = document.getElementById('profile-posts-grid');
  if (!grid) return;
  if (!APP_STATE.ownPosts.length) {
    grid.innerHTML = '<div class="profile-empty"><p>No uploads yet. Share a post or reel to display it here.</p></div>';
    return;
  }
  grid.innerHTML = APP_STATE.ownPosts.map((content) => {
    const thumb = content.image_url || content.video_url || content.avatar;
    return `<div class="grid-item" data-post-id="${content.id}" onclick="openPostModal('${thumb}')"><img src="${thumb}" alt="Post"/><div class="grid-hover"><span>0 likes</span><span>${escapeHtml(content.type)}</span></div></div>`;
  }).join('');
}

function updateProfileCounts() {
  APP_STATE.profile.postsCount = APP_STATE.ownPosts.length;
  document.getElementById('profile-posts-count').textContent = APP_STATE.profile.postsCount.toLocaleString();
  document.getElementById('profile-followers-count').textContent = (APP_STATE.profile.followers || 0).toLocaleString();
  document.getElementById('profile-following-count').textContent = (APP_STATE.profile.following || 0).toLocaleString();
}

function openProfileTab(tab) {
  const btn = document.querySelector(`.profile-tab[data-tab="${tab}"]`);
  if (btn) switchProfileTab(btn, tab);
}

function switchProfileTab(btn, tab) {
  document.querySelectorAll('.profile-tab').forEach((t) => t.classList.remove('active'));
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
  if (tab !== 'posts') showToast(`${tab} tab selected`);
}

function refreshProfileDisplay() {
  const p = APP_STATE.profile;
  document.getElementById('display-username').textContent = p.username;
  document.getElementById('display-name').textContent = p.name;
  document.getElementById('display-bio').innerHTML = escapeHtml(p.bio).replace(/\n/g, '<br>');
  document.getElementById('profile-avatar-img').src = p.avatar;
  document.getElementById('right-username').textContent = p.username;
  document.getElementById('right-name').textContent = p.name;
  updateProfileCounts();
}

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
  if (!name || !username) {
    showToast('Name and username are required.');
    return;
  }
  APP_STATE.profile.name = name;
  APP_STATE.profile.username = username;
  APP_STATE.profile.bio = document.getElementById('edit-bio-input').value.trim();
  APP_STATE.profile.website = document.getElementById('edit-website-input').value.trim();
  if (APP_STATE.currentUser) {
    APP_STATE.currentUser.name = name;
    APP_STATE.currentUser.username = username;
    persistCurrentUser();
  }
  updateSidebarUser(username, name, APP_STATE.profile.avatar);
  updateRightPanel(username, name);
  refreshProfileDisplay();
  closeModal('edit-profile-modal');
  showToast('Profile updated.');
}

function triggerAvatarUpload() {
  document.getElementById('avatar-upload').click();
}

function handleAvatarUpload(e) {
  const file = e.target.files[0];
  if (!file) return;
  const url = URL.createObjectURL(file);
  APP_STATE.profile.avatar = url;
  if (APP_STATE.currentUser) APP_STATE.currentUser.avatar = url;
  refreshProfileDisplay();
  updateSidebarUser(APP_STATE.profile.username, APP_STATE.profile.name, url);
  document.getElementById('edit-avatar-preview').src = url;
  showToast('Profile picture updated.');
}

function getPostDataFromCard(card) {
  if (!card) return null;
  const postId = card.dataset.postId || card.dataset.savedId || `saved-${Date.now()}`;
  const post = APP_STATE.ownPosts.find((item) => String(item.id) === String(postId));
  if (post) return { ...post };
  return {
    id: postId,
    username: card.querySelector('.post-username')?.textContent || APP_STATE.profile.username,
    image_url: card.querySelector('.post-image')?.src || '',
    video_url: card.querySelector('video')?.src || '',
    caption: card.querySelector('.post-caption')?.textContent || '',
  };
}

function toggleLike(btn) {
  btn.classList.toggle('liked');
  const icon = btn.querySelector('svg');
  if (icon) {
    icon.style.fill = btn.classList.contains('liked') ? '#ed4956' : 'none';
    icon.style.stroke = btn.classList.contains('liked') ? '#ed4956' : 'currentColor';
  }
}

function toggleSave(btn) {
  const card = btn.closest('.post-card');
  const post = getPostDataFromCard(card);
  if (!post) return;
  const isSaving = !btn.classList.contains('saved');
  btn.classList.toggle('saved', isSaving);
  if (isSaving) {
    if (!APP_STATE.savedPosts.some((item) => String(item.id) === String(post.id))) APP_STATE.savedPosts.unshift(post);
    showToast('Saved to frontend saved collection.');
  } else {
    APP_STATE.savedPosts = APP_STATE.savedPosts.filter((item) => String(item.id) !== String(post.id));
    showToast('Removed from saved collection.');
  }
  renderSavedPosts();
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
  grid.innerHTML = APP_STATE.savedPosts.map((saved) => {
    const thumb = saved.image_url || saved.video_url || saved.avatar || 'avatar_1.png';
    return `<div class="saved-card"><div class="saved-card-media"><img src="${thumb}" alt="Saved post"/></div><div class="saved-card-info"><div class="saved-card-title">${escapeHtml(saved.username)}</div><div class="saved-card-meta">${escapeHtml(saved.caption || 'Saved from feed')}</div></div><button class="saved-card-remove" onclick="removeSavedPost('${saved.id}')" type="button">Remove</button></div>`;
  }).join('');
}

function removeSavedPost(savedId) {
  APP_STATE.savedPosts = APP_STATE.savedPosts.filter((p) => String(p.id) !== String(savedId));
  renderSavedPosts();
}

let activePostMenu = null;

function togglePostMenu(btn) {
  const card = btn.closest('.post-card');
  const menu = document.getElementById('post-menu');
  if (!card || !menu) return;
  const postId = card.dataset.postId;
  const rect = btn.getBoundingClientRect();
  menu.innerHTML = `<button class="post-menu-item" type="button" onclick="deletePost('${postId}')">Delete post</button>`;
  menu.style.display = activePostMenu === postId ? 'none' : 'block';
  menu.style.top = `${rect.bottom + window.scrollY + 8}px`;
  menu.style.left = `${Math.max(rect.left + window.scrollX - 120, 16)}px`;
  activePostMenu = activePostMenu === postId ? null : postId;
}

function hidePostMenu() {
  const menu = document.getElementById('post-menu');
  if (menu) menu.style.display = 'none';
  activePostMenu = null;
}

function openPostModal(src) {
  document.getElementById('reel-viewer-img').src = src;
  document.getElementById('reel-viewer-img').style.objectFit = 'contain';
  document.getElementById('reel-viewer-username').textContent = APP_STATE.profile.username;
  document.getElementById('reel-viewer-caption').textContent = '';
  document.getElementById('reel-viewer-likes').textContent = '';
  openModal('reel-viewer-modal');
}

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
}

function renderUsersTable(users) {
  const tbody = document.getElementById('users-tbody');
  if (!tbody) return;
  tbody.innerHTML = users.map((u) => `
    <tr data-id="${u.id}">
      <td><div class="user-cell"><img src="${u.avatar}" alt="${escapeHtml(u.username)}"/><div class="user-cell-info"><span class="username">${escapeHtml(u.username)}</span><span class="fullname">${escapeHtml(u.name)}</span></div></div></td>
      <td>${escapeHtml(u.email)}</td>
      <td><span class="role-badge ${u.role === 'admin' ? 'role-admin' : 'role-user'}">${escapeHtml(u.role)}</span></td>
      <td><span class="status-badge status-${u.status}">${escapeHtml(u.status)}</span></td>
      <td>${formatDate(u.joined)}</td>
      <td><div class="table-actions"><button class="action-icon-btn" onclick="openEditUser(${u.id})">Edit</button><button class="action-icon-btn danger" onclick="confirmDeleteUser(${u.id})">Delete</button></div></td>
    </tr>`).join('');
  updateUserStats(users);
}

function updateUserStats(users) {
  document.getElementById('total-users-count').textContent = users.length;
  document.getElementById('active-users-count').textContent = users.filter((u) => u.status === 'active').length;
  document.getElementById('admin-users-count').textContent = users.filter((u) => u.role === 'admin').length;
  document.getElementById('suspended-users-count').textContent = users.filter((u) => u.status === 'suspended').length;
}

function filterUsers(q) {
  const lower = q.toLowerCase();
  renderUsersTable(USERS.filter((u) => u.username.toLowerCase().includes(lower) || u.name.toLowerCase().includes(lower) || u.email.toLowerCase().includes(lower)));
}

function openEditUser(id) {
  const user = USERS.find((u) => u.id === id);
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
  const id = Number(document.getElementById('edit-user-id').value);
  const user = USERS.find((u) => u.id === id);
  if (!user) return;
  user.name = document.getElementById('eu-name').value.trim();
  user.username = document.getElementById('eu-username').value.trim();
  user.email = document.getElementById('eu-email').value.trim();
  user.role = document.getElementById('eu-role').value;
  user.status = document.getElementById('eu-status').value;
  renderUsersTable(USERS);
  closeModal('edit-user-modal');
}

function confirmDeleteUser(id) {
  const user = USERS.find((u) => u.id === id);
  if (!user || user.email === 'admin@example.com') return;
  USERS = USERS.filter((u) => u.id !== id);
  renderUsersTable(USERS);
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
  if (!name || !username || !email) return showToast('Please fill all required fields.');
  const localUser = { id: Date.now(), username, name, email, password: 'password', role: document.getElementById('au-role').value, status: 'active', avatar: avatarForUsername(username), joined: new Date().toISOString().split('T')[0] };
  try {
    const created = await apiFetch('/users', { method: 'POST', body: JSON.stringify({ username, email, password: 'DemoPass123!', full_name: name, bio: '', profile_picture: localUser.avatar }) });
    localUser.id = created.user_id;
    showToast('User saved in backend users table.');
  } catch {
    showToast('Backend save failed; user added in frontend only.');
  }
  USERS.push(localUser);
  renderUsersTable(USERS);
  closeModal('add-user-modal');
}

async function ensureBackendUser(user) {
  if (!user) return null;
  try {
    const backendUsers = await apiFetch('/users');
    const existing = backendUsers.find((u) => u.username === user.username || u.email === user.email);
    if (existing) {
      user.id = existing.user_id;
      return user;
    }
    const created = await apiFetch('/users', { method: 'POST', body: JSON.stringify({ username: user.username, email: user.email, password: 'DemoPass123!', full_name: user.name, bio: '', profile_picture: user.avatar }) });
    user.id = created.user_id;
  } catch {
    return user;
  }
  return user;
}

async function initMessagesPage() {
  const label = document.getElementById('messages-current-user');
  if (label) label.textContent = APP_STATE.currentUser ? `Signed in as ${APP_STATE.currentUser.username}` : 'Direct messages';
  renderMessageContacts();
}

function renderMessageContacts(query = '') {
  const list = document.getElementById('conversation-list');
  if (!list) return;
  const current = APP_STATE.currentUser;
  const lower = query.toLowerCase();
  const contacts = USERS.filter((u) => current && u.username !== current.username && (u.username.toLowerCase().includes(lower) || u.name.toLowerCase().includes(lower)));
  list.innerHTML = contacts.map((u) => `
    <button class="conversation-item ${APP_STATE.activeConversationUser?.username === u.username ? 'active' : ''}" onclick="openDmWithUsername('${u.username}')">
      <img src="${u.avatar}" alt="${escapeHtml(u.username)}"/>
      <span><strong>${escapeHtml(u.username)}</strong><small>${escapeHtml(u.name)}</small></span>
    </button>`).join('');
}

async function openDmWithUsername(username) {
  const otherUser = USERS.find((u) => u.username === username);
  if (!APP_STATE.currentUser || !otherUser) return;
  navigate('messages');
  try {
    await ensureBackendUser(APP_STATE.currentUser);
    await ensureBackendUser(otherUser);
    const conversation = await apiFetch('/conversations', {
      method: 'POST',
      body: JSON.stringify({ participant_one_id: APP_STATE.currentUser.id, participant_two_id: otherUser.id, seen: false }),
    });
    APP_STATE.activeConversation = conversation;
    APP_STATE.activeConversationUser = otherUser;
    APP_STATE.activeMessages = await apiFetch(`/conversations/${conversation.conversation_id}/messages`);
    renderActiveConversation();
  } catch (error) {
    console.warn('DM failed:', error);
    APP_STATE.activeConversation = { conversation_id: `local-${username}`, seen: false };
    APP_STATE.activeConversationUser = otherUser;
    APP_STATE.activeMessages = [];
    renderActiveConversation();
    showToast('Backend DM save failed; showing local chat view.');
  }
}

function renderActiveConversation() {
  const empty = document.getElementById('chat-empty-state');
  const panel = document.getElementById('chat-active-panel');
  if (!empty || !panel || !APP_STATE.activeConversationUser) return;
  empty.style.display = 'none';
  panel.style.display = 'flex';
  document.getElementById('chat-user-avatar').src = APP_STATE.activeConversationUser.avatar;
  document.getElementById('chat-user-name').textContent = APP_STATE.activeConversationUser.username;
  document.getElementById('chat-user-status').textContent = APP_STATE.activeConversation?.seen ? 'Seen' : 'Not seen yet';
  renderMessages();
  renderMessageContacts(document.getElementById('message-search-input')?.value || '');
}

function renderMessages() {
  const list = document.getElementById('message-list');
  if (!list) return;
  list.innerHTML = APP_STATE.activeMessages.map((message) => {
    const mine = message.sender_id === APP_STATE.currentUser?.id;
    return `<div class="message-bubble ${mine ? 'mine' : 'theirs'}">${escapeHtml(message.content)}<small>${mine ? 'You' : escapeHtml(APP_STATE.activeConversationUser.username)}</small></div>`;
  }).join('');
  list.scrollTop = list.scrollHeight;
  const receipt = document.getElementById('read-receipt');
  if (receipt) receipt.textContent = APP_STATE.activeConversation?.seen ? 'Seen' : 'Not seen yet';
}

async function sendActiveMessage(event) {
  event.preventDefault();
  const input = document.getElementById('message-input');
  const content = input.value.trim();
  if (!content || !APP_STATE.activeConversationUser) return;
  input.value = '';
  const localMessage = { message_id: `local-${Date.now()}`, conversation_id: APP_STATE.activeConversation.conversation_id, sender_id: APP_STATE.currentUser.id, receiver_id: APP_STATE.activeConversationUser.id, content, sent_at: new Date().toISOString() };
  try {
    const saved = await apiFetch(`/conversations/${APP_STATE.activeConversation.conversation_id}/messages`, {
      method: 'POST',
      body: JSON.stringify({ conversation_id: APP_STATE.activeConversation.conversation_id, sender_id: APP_STATE.currentUser.id, receiver_id: APP_STATE.activeConversationUser.id, content }),
    });
    APP_STATE.activeMessages.push(saved);
    APP_STATE.activeConversation.seen = false;
    showToast('Message saved in backend messages table.');
  } catch {
    APP_STATE.activeMessages.push(localMessage);
    APP_STATE.activeConversation.seen = false;
    showToast('Backend message save failed; message shown locally.');
  }
  renderMessages();
}

async function markActiveConversationSeen() {
  if (!APP_STATE.activeConversation) return;
  APP_STATE.activeConversation.seen = true;
  try {
    await apiFetch(`/conversations/${APP_STATE.activeConversation.conversation_id}`, { method: 'PUT', body: JSON.stringify({ seen: true }) });
    showToast('Read receipt saved in conversations table.');
  } catch {
    showToast('Marked seen locally.');
  }
  renderActiveConversation();
}

function openModal(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.style.display = 'flex';
  el.offsetHeight;
  el.classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeModal(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.remove('open');
  setTimeout(() => {
    el.style.display = 'none';
    if (!document.querySelector('.modal-overlay.open')) document.body.style.overflow = '';
  }, 180);
}

let toastTimer = null;
function showToast(msg) {
  const toast = document.getElementById('toast');
  if (!toast) return;
  toast.textContent = msg;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 3200);
}

function initCaptionCounter() {
  const ta = document.getElementById('post-caption-input');
  const counter = document.getElementById('caption-char-count');
  if (ta && counter) ta.addEventListener('input', () => { counter.textContent = `${ta.value.length} / 2200`; });
}

function initBioCounter() {
  const ta = document.getElementById('edit-bio-input');
  const counter = document.getElementById('bio-char-count');
  if (ta && counter) ta.addEventListener('input', () => { counter.textContent = `${ta.value.length} / 150`; });
}

function updateBioCounter() {
  const ta = document.getElementById('edit-bio-input');
  const counter = document.getElementById('bio-char-count');
  if (ta && counter) counter.textContent = `${ta.value.length} / 150`;
}

function formatDate(dateStr) {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

document.addEventListener('click', (e) => {
  if (e.target.closest('.post-more') || e.target.closest('#post-menu')) return;
  hidePostMenu();
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    ['create-flow-modal', 'create-modal', 'edit-profile-modal', 'edit-user-modal', 'add-user-modal', 'reel-viewer-modal'].forEach(closeModal);
  }
});
