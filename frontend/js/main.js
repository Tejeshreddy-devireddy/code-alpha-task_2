// Layout, Widgets, Search, and Toast Utilities for ConnectHub

/**
 * Extract URL query parameters
 */
function getQueryParam(param) {
  const urlParams = new URLSearchParams(window.location.search);
  return urlParams.get(param);
}
window.getQueryParam = getQueryParam;


/**
 * Toast Notification system
 * @param {string} message - Text alert to show
 * @param {string} type - Toast type ('success', 'error', 'info')
 */
function showToast(message, type = 'info') {
  let container = document.getElementById('toast-container');
  
  // Create toast container dynamically if missing
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    container.className = 'toast-container';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  
  // Icon based on type
  let icon = 'fa-circle-info';
  if (type === 'success') icon = 'fa-circle-check';
  if (type === 'error') icon = 'fa-circle-xmark';

  toast.innerHTML = `
    <i class="fa-solid ${icon}"></i>
    <span>${message}</span>
  `;

  container.appendChild(toast);

  // Animate and remove after 3 seconds
  setTimeout(() => {
    toast.classList.add('fade-out');
    toast.addEventListener('animationend', () => {
      toast.remove();
    });
  }, 3000);
}

// Make showToast globally accessible
window.showToast = showToast;

/**
 * Initialize Sidebar user card details
 */
function loadSidebarUser() {
  const currentUser = JSON.parse(localStorage.getItem('user'));
  if (!currentUser) return;

  const sidebarUserImg = document.getElementById('sidebar-user-avatar');
  const sidebarUserName = document.getElementById('sidebar-user-name');
  const sidebarUserHandle = document.getElementById('sidebar-user-handle');

  const avatarPath = window.resolveImagePath(currentUser.profilePicture);
  const profilePath = `profile.html?username=${currentUser.username}`;

  if (sidebarUserImg) {
    sidebarUserImg.src = avatarPath;
    sidebarUserImg.parentElement.onclick = () => {
      window.location.href = profilePath;
    };
  }
  if (sidebarUserName) sidebarUserName.textContent = currentUser.name;
  if (sidebarUserHandle) sidebarUserHandle.textContent = `@${currentUser.username}`;
}

window.loadSidebarUser = loadSidebarUser;

/**
 * Load and display suggested users
 */
async function loadSuggestedUsers() {
  const container = document.getElementById('suggested-users-list');
  if (!container) return;

  container.innerHTML = `
    <div style="text-align:center; padding:10px;">
      <i class="fa-solid fa-circle-notch fa-spin" style="color:var(--secondary-color);"></i>
    </div>
  `;

  try {
    const data = await apiCall('/users/suggested');
    if (data.success) {
      renderSuggestions(data.users, container);
    }
  } catch (error) {
    container.innerHTML = `<p style="color:var(--text-muted); font-size:12px;">Failed to load suggestions</p>`;
  }
}

function renderSuggestions(users, container) {
  if (users.length === 0) {
    container.innerHTML = `<p style="color:var(--text-muted); font-size:12px; text-align:center;">No suggestions available</p>`;
    return;
  }

  container.innerHTML = '';
  const currentUser = JSON.parse(localStorage.getItem('user'));

  users.forEach(user => {
    const isFollowing = currentUser.following.includes(user._id);
    const profilePath = `profile.html?username=${user.username}`;

    const card = document.createElement('div');
    card.className = 'suggested-user-item';
    card.id = `suggested-user-${user._id}`;

    card.innerHTML = `
      <div class="suggested-user-info" onclick="window.location.href='${profilePath}'">
        <img src="${window.resolveImagePath(user.profilePicture)}" alt="${user.name}">
        <div>
          <div class="s-user-name">${user.name}</div>
          <div class="s-user-handle">@${user.username}</div>
        </div>
      </div>
      <button class="follow-toggle-btn ${isFollowing ? 'following' : ''}" onclick="handleSuggestionFollow('${user._id}', this)">
        ${isFollowing ? 'Following' : 'Follow'}
      </button>
    `;
    container.appendChild(card);
  });
}

/**
 * Follow / Unfollow user in widgets
 */
async function handleSuggestionFollow(userId, button) {
  const isFollowing = button.classList.contains('following');

  // Optimistic UI updates
  if (isFollowing) {
    button.classList.remove('following');
    button.textContent = 'Follow';
  } else {
    button.classList.add('following');
    button.textContent = 'Following';
  }

  try {
    const endpoint = `/users/${userId}/${isFollowing ? 'unfollow' : 'follow'}`;
    const data = await apiCall(endpoint, { method: 'POST' });

    // Sync following lists in local storage
    const currentUser = JSON.parse(localStorage.getItem('user'));
    currentUser.following = data.currentUser.following;
    localStorage.setItem('user', JSON.stringify(currentUser));

    showToast(isFollowing ? 'User unfollowed' : 'User followed!', 'success');
  } catch (error) {
    console.error('Widget follow error:', error.message);
    
    // Rollback changes
    if (isFollowing) {
      button.classList.add('following');
      button.textContent = 'Following';
    } else {
      button.classList.remove('following');
      button.textContent = 'Follow';
    }
    showToast('Failed to perform follow action', 'error');
  }
}

/**
 * Render Mock Trending Hashtags
 */
function loadTrendingHashtags() {
  const container = document.getElementById('hashtags-list');
  if (!container) return;

  const mockTrends = [
    { name: '#connecthub', posts: '12.4K posts' },
    { name: '#javascript', posts: '85.2K posts' },
    { name: '#mongodb', posts: '22.8K posts' },
    { name: '#expressjs', posts: '19.5K posts' },
    { name: '#webdev', posts: '64.1K posts' }
  ];

  container.innerHTML = '';
  mockTrends.forEach(trend => {
    const li = document.createElement('li');
    li.className = 'hashtag-item';
    
    const searchPath = `explore.html?q=${encodeURIComponent(trend.name)}`;

    li.innerHTML = `
      <a href="${searchPath}">
        <span class="hashtag-name">${trend.name}</span>
        <span class="hashtag-posts-count">${trend.posts}</span>
      </a>
    `;
    container.appendChild(li);
  });
}

/**
 * Render Mock Activity Notification lists
 */
function loadRecentActivity() {
  const container = document.getElementById('activity-list');
  if (!container) return;

  const mockActivities = [
    { icon: 'fa-user-plus', text: '<span>@jane_doe</span> followed you.' },
    { icon: 'fa-heart', text: '<span>@john_smith</span> liked your post.' },
    { icon: 'fa-comment', text: '<span>@alice_wonder</span> commented: "Stellar work!"' }
  ];

  container.innerHTML = '';
  mockActivities.forEach(act => {
    const div = document.createElement('div');
    div.className = 'activity-item';
    div.innerHTML = `
      <i class="fa-solid ${act.icon} activity-icon"></i>
      <span class="activity-text">${act.text}</span>
    `;
    container.appendChild(div);
  });
}

/**
 * Highlight Left Sidebar Navigation Links based on active path
 */
function highlightNav() {
  const path = window.location.pathname;
  const isSubFolder = path.includes('/pages/');

  const items = {
    home: document.getElementById('nav-home'),
    explore: document.getElementById('nav-explore'),
    profile: document.getElementById('nav-profile'),
    following: document.getElementById('nav-following'),
  };

  // Clear all actives
  Object.values(items).forEach(el => {
    if (el) el.classList.remove('active');
  });

  // Assign active
  if (path.endsWith('index.html') || path.endsWith('/') || path.includes('feed')) {
    if (items.home) items.home.classList.add('active');
  } else if (path.includes('explore.html')) {
    if (items.explore) items.explore.classList.add('active');
  } else if (path.includes('profile.html')) {
    if (items.profile) items.profile.classList.add('active');
  }
}

/**
 * Setup Global Search box redirect/input actions
 */
function setupSearch() {
  const searchInputs = document.querySelectorAll('.global-search-input');
  if (searchInputs.length === 0) return;

  const path = window.location.pathname;
  const isExplorePage = path.includes('explore.html');

  searchInputs.forEach(input => {
    // If we're on the explore page, pre-fill from query params and support live keyup search
    if (isExplorePage) {
      const urlQuery = getQueryParam('q');
      if (urlQuery) {
        input.value = urlQuery;
        triggerExploreSearch(urlQuery);
      }

      input.addEventListener('input', (e) => {
        const value = e.target.value.trim();
        triggerExploreSearch(value);
      });
    } else {
      // If on other pages, redirect to explore.html when pressing enter
      input.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
          const value = input.value.trim();
          if (value !== '') {
            const redirectUrl = `explore.html?q=${encodeURIComponent(value)}`;
            window.location.href = redirectUrl;
          }
        }
      });
    }
  });
}

/**
 * Handle Search logic (for explore.html page)
 */
async function triggerExploreSearch(query) {
  const resultsContainer = document.getElementById('search-results-list');
  if (!resultsContainer) return;

  if (query === '') {
    resultsContainer.innerHTML = `<p style="color:var(--text-muted); font-size:14px; text-align:center; padding:24px;">Search for ConnectHub users by name or username.</p>`;
    return;
  }

  resultsContainer.innerHTML = `
    <div class="spinner-container">
      <div class="spinner"></div>
    </div>
  `;

  try {
    const data = await apiCall(`/users/search?q=${encodeURIComponent(query)}`);
    if (data.success) {
      renderSearchResults(data.users, resultsContainer);
    }
  } catch (error) {
    resultsContainer.innerHTML = `<p style="color:var(--like-color); font-size:14px; text-align:center; padding:24px;">Search failed: ${error.message}</p>`;
  }
}

function renderSearchResults(users, container) {
  if (users.length === 0) {
    container.innerHTML = `<p style="color:var(--text-muted); font-size:14px; text-align:center; padding:24px;">No users found matching your search query.</p>`;
    return;
  }

  container.innerHTML = '';
  const currentUser = JSON.parse(localStorage.getItem('user'));

  users.forEach(user => {
    const isFollowing = currentUser.following.includes(user._id);
    const profilePath = `profile.html?username=${user.username}`;

    const card = document.createElement('div');
    card.className = 'search-result-card';

    card.innerHTML = `
      <div class="search-result-left" onclick="window.location.href='${profilePath}'">
        <img src="${window.resolveImagePath(user.profilePicture)}" alt="${user.name}">
        <div>
          <div class="search-result-name">${user.name}</div>
          <div class="search-result-handle">@${user.username}</div>
          <div class="search-result-bio">${user.bio || 'No bio.'}</div>
        </div>
      </div>
      <button class="follow-toggle-btn ${isFollowing ? 'following' : ''}" onclick="handleSuggestionFollow('${user._id}', this)">
        ${isFollowing ? 'Following' : 'Follow'}
      </button>
    `;
    container.appendChild(card);
  });
}

// Initialise everything on DOM load
document.addEventListener('DOMContentLoaded', () => {
  highlightNav();
  loadSidebarUser();
  loadSuggestedUsers();
  loadTrendingHashtags();
  loadRecentActivity();
  setupSearch();
  setupThemeToggle();
});

/**
 * Setup Theme Switcher (Sidebar & Floating FAB)
 */
function setupThemeToggle() {
  // Define toggle function
  window.toggleTheme = () => {
    const isDark = document.body.classList.toggle('dark-mode');
    localStorage.setItem('theme', isDark ? 'dark' : 'light');
    updateThemeToggleIcons();
    if (window.showToast) {
      window.showToast(isDark ? 'Dark mode enabled' : 'Light mode enabled', 'info');
    }
  };

  function updateThemeToggleIcons() {
    const isDark = document.body.classList.contains('dark-mode');
    
    // Update FAB icon
    const fabIcon = document.querySelector('#theme-toggle-btn i');
    if (fabIcon) {
      fabIcon.className = isDark ? 'fa-solid fa-sun' : 'fa-solid fa-moon';
    }

    // Update Sidebar item icon and text
    const sidebarIcon = document.querySelector('#nav-theme-toggle i');
    const sidebarText = document.querySelector('#nav-theme-toggle span');
    if (sidebarIcon) {
      sidebarIcon.className = isDark ? 'fa-solid fa-sun' : 'fa-solid fa-moon';
    }
    if (sidebarText) {
      sidebarText.textContent = isDark ? 'Light Mode' : 'Dark Mode';
    }
  }

  // 1. Create and Append Floating FAB
  if (!document.getElementById('theme-toggle-btn')) {
    const fab = document.createElement('button');
    fab.id = 'theme-toggle-btn';
    fab.className = 'theme-toggle-fab';
    fab.title = 'Toggle Dark/Light Mode';
    fab.onclick = () => window.toggleTheme();
    fab.innerHTML = '<i class="fa-solid fa-moon"></i>';
    document.body.appendChild(fab);
  }

  // 2. Append Theme Toggle to Sidebar nav list if present
  const navLinks = document.querySelector('.nav-links');
  if (navLinks && !document.getElementById('nav-theme-toggle')) {
    const themeLi = document.createElement('li');
    themeLi.className = 'nav-item';
    themeLi.id = 'nav-theme-toggle';
    
    const isDark = document.body.classList.contains('dark-mode');
    themeLi.innerHTML = `
      <a href="#" onclick="event.preventDefault(); window.toggleTheme();">
        <i class="fa-solid ${isDark ? 'fa-sun' : 'fa-moon'}"></i>
        <span>${isDark ? 'Light Mode' : 'Dark Mode'}</span>
      </a>
    `;

    // Insert before the last child (which is logout)
    const logoutItem = navLinks.lastElementChild;
    if (logoutItem) {
      navLinks.insertBefore(themeLi, logoutItem);
    } else {
      navLinks.appendChild(themeLi);
    }
  }

  // Initial icon state update
  updateThemeToggleIcons();
}

