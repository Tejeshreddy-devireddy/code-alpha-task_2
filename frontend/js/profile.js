// Profile Management for ConnectHub

let viewedUserId = null; // Stored user id of profile page being viewed



/**
 * Load and display profile stats and posts
 */
async function loadProfile() {
  const currentUser = JSON.parse(localStorage.getItem('user'));
  if (!currentUser) return;

  const usernameParam = getQueryParam('username');
  // If no username query parameter, default to viewing self
  const profileIdentifier = usernameParam || currentUser.username;

  const profileContainer = document.getElementById('profile-content');
  const userPostsContainer = document.getElementById('profile-posts-list');
  
  if (!profileContainer || !userPostsContainer) return;

  try {
    const data = await apiCall(`/users/${profileIdentifier}`);
    if (data.success) {
      viewedUserId = data.user._id;
      renderProfileHeader(data.user, currentUser);
      renderUserPosts(data.posts, userPostsContainer);
    }
  } catch (error) {
    console.error('Error loading profile:', error.message);
    if (window.showToast) window.showToast('User profile not found', 'error');
    profileContainer.innerHTML = `
      <div style="text-align: center; padding: 48px; color: var(--text-muted);">
        <i class="fa-solid fa-user-slash" style="font-size: 40px; margin-bottom: 16px;"></i>
        <h2>Profile Not Found</h2>
        <p>The user you are looking for does not exist or has been removed.</p>
        <a href="index.html" style="display:inline-block; margin-top:16px; color:var(--secondary-color); font-weight:600;">Go Back Home</a>
      </div>
    `;
  }
}

/**
 * Render user profile stats header card
 */
function renderProfileHeader(viewedUser, currentUser) {
  const isSelf = viewedUser._id === currentUser._id;
  const isFollowing = viewedUser.followers.includes(currentUser._id);

  // Set page Title
  document.title = `${viewedUser.name} (@${viewedUser.username}) | ConnectHub`;

  const avatarPath = window.resolveImagePath(viewedUser.profilePicture);
  const joinedDate = new Date(viewedUser.createdAt).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'long',
  });

  const headerContainer = document.getElementById('profile-header-card');
  if (!headerContainer) return;

  headerContainer.innerHTML = `
    <div class="profile-header-main">
      <div class="profile-avatar-container">
        <img src="${avatarPath}" alt="${viewedUser.name}">
        ${isSelf ? `
          <div class="avatar-upload-overlay" onclick="triggerAvatarUpload()" title="Change Profile Picture">
            <i class="fa-solid fa-camera"></i>
          </div>
        ` : ''}
      </div>

      <div class="profile-info-block">
        <div class="profile-name-row">
          <h2>${viewedUser.name}</h2>
          <div class="profile-actions-area">
            ${isSelf ? `
              <button class="profile-btn" onclick="openProfileEditModal()">Edit Profile</button>
            ` : `
              <button class="profile-btn ${isFollowing ? '' : 'primary'}" id="follow-profile-btn" onclick="handleProfileFollowToggle('${viewedUser._id}')">
                ${isFollowing ? 'Following' : 'Follow'}
              </button>
            `}
          </div>
        </div>

        <div class="profile-username-tag">@${viewedUser.username}</div>

        <div class="profile-stats-row">
          <div class="profile-stat-item"><span id="profile-posts-count">${viewedUser.postsCount}</span> posts</div>
          <div class="profile-stat-item"><span id="profile-followers-count">${viewedUser.followersCount}</span> followers</div>
          <div class="profile-stat-item"><span id="profile-following-count">${viewedUser.followingCount}</span> following</div>
        </div>

        <div class="profile-bio-text">${viewedUser.bio || 'No bio yet.'}</div>
        <div class="profile-joined-date">
          <i class="fa-regular fa-calendar-days"></i> Joined ${joinedDate}
        </div>
      </div>
    </div>
  `;

  // Pre-fill the edit form if it's our profile
  if (isSelf) {
    const editName = document.getElementById('edit-profile-name');
    const editBio = document.getElementById('edit-profile-bio');
    const editPreview = document.getElementById('edit-avatar-preview');

    if (editName) editName.value = viewedUser.name;
    if (editBio) editBio.value = viewedUser.bio || '';
    if (editPreview) editPreview.src = avatarPath;
  }
}

/**
 * Render user posts feed inside profile posts list
 */
function renderUserPosts(posts, container) {
  // We can leverage the same feed renderer logic from feed.js, which populates
  // likes, comments, deletes, etc.
  if (window.renderPosts) {
    window.renderPosts(posts, container);
  } else {
    container.innerHTML = `<p style="text-align:center; color:var(--text-muted);">Posts feed error</p>`;
  }
}

/**
 * Handle Profile follow/unfollow toggle
 */
async function handleProfileFollowToggle(userId) {
  const followBtn = document.getElementById('follow-profile-btn');
  const followersCountSpan = document.getElementById('profile-followers-count');
  if (!followBtn || !followersCountSpan) return;

  const isFollowing = !followBtn.classList.contains('primary');
  let followersCount = parseInt(followersCountSpan.textContent) || 0;

  // Optimistic UI updates
  if (isFollowing) {
    followBtn.classList.add('primary');
    followBtn.textContent = 'Follow';
    followersCount = Math.max(0, followersCount - 1);
  } else {
    followBtn.classList.remove('primary');
    followBtn.textContent = 'Following';
    followersCount += 1;
  }
  followersCountSpan.textContent = followersCount;

  try {
    const endpoint = `/users/${userId}/${isFollowing ? 'unfollow' : 'follow'}`;
    const data = await apiCall(endpoint, { method: 'POST' });

    // Sync state and stats with response details
    followersCountSpan.textContent = data.followedUser.followersCount;
    
    // Update following listings in local storage session
    const currentUser = JSON.parse(localStorage.getItem('user'));
    currentUser.following = data.currentUser.following;
    localStorage.setItem('user', JSON.stringify(currentUser));

    if (window.showToast) {
      window.showToast(isFollowing ? 'User unfollowed' : 'User followed!', 'success');
    }
  } catch (error) {
    console.error('Follow action failed:', error.message);
    
    // Rollback changes
    if (isFollowing) {
      followBtn.classList.remove('primary');
      followBtn.textContent = 'Following';
      followersCountSpan.textContent = followersCount + 1;
    } else {
      followBtn.classList.add('primary');
      followBtn.textContent = 'Follow';
      followersCountSpan.textContent = Math.max(0, followersCount - 1);
    }
    if (window.showToast) window.showToast('Action failed', 'error');
  }
}

/**
 * Trigger hidden file upload input
 */
function triggerAvatarUpload() {
  const fileInput = document.getElementById('edit-profile-avatar-input');
  if (fileInput) fileInput.click();
}

/**
 * Handle avatar image file select & preview
 */
function handleAvatarSelect(e) {
  const fileInput = e.target;
  const preview = document.getElementById('edit-avatar-preview');

  if (!preview) return;

  if (fileInput.files && fileInput.files[0]) {
    const reader = new FileReader();
    reader.onload = function(evt) {
      preview.src = evt.target.result;
    }
    reader.readAsDataURL(fileInput.files[0]);
  }
}

/**
 * Submit Profile changes via FormData
 */
async function handleProfileUpdateSubmit(e) {
  e.preventDefault();

  const nameInput = document.getElementById('edit-profile-name');
  const bioInput = document.getElementById('edit-profile-bio');
  const fileInput = document.getElementById('edit-profile-avatar-input');

  if (!nameInput || !bioInput) return;

  if (nameInput.value.trim() === '') {
    if (window.showToast) window.showToast('Name is required', 'error');
    return;
  }

  const formData = new FormData();
  formData.append('name', nameInput.value.trim());
  formData.append('bio', bioInput.value.trim());
  if (fileInput && fileInput.files[0]) {
    formData.append('profilePicture', fileInput.files[0]);
  }

  try {
    const data = await apiCall('/users/profile', {
      method: 'PUT',
      body: formData
    });

    if (data.success) {
      // Update local storage session user info
      localStorage.setItem('user', JSON.stringify(data.user));
      
      closeProfileEditModal();
      if (window.showToast) window.showToast('Profile updated!', 'success');
      
      // Reload profile
      loadProfile();
      
      // Update header avatar in sidebars if active
      if (window.loadSidebarUser) window.loadSidebarUser();
    }
  } catch (error) {
    if (window.showToast) window.showToast(error.message, 'error');
  }
}

// Modal controls
function openProfileEditModal() {
  const modal = document.getElementById('edit-profile-modal');
  if (modal) modal.classList.add('show');
}

function closeProfileEditModal() {
  const modal = document.getElementById('edit-profile-modal');
  if (modal) modal.classList.remove('show');
}

// Wire listeners on load
document.addEventListener('DOMContentLoaded', () => {
  if (document.getElementById('profile-content')) {
    loadProfile();
  }

  // Profile edit forms
  const profileForm = document.getElementById('edit-profile-form');
  if (profileForm) {
    profileForm.addEventListener('submit', handleProfileUpdateSubmit);
  }

  const avatarInput = document.getElementById('edit-profile-avatar-input');
  if (avatarInput) {
    avatarInput.addEventListener('change', handleAvatarSelect);
  }

  const closeEditBtn = document.getElementById('close-profile-modal-btn');
  if (closeEditBtn) {
    closeEditBtn.addEventListener('click', closeProfileEditModal);
  }
});
