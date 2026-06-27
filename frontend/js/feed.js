// Feed and Post Actions for ConnectHub

let activeFeedType = 'all'; // 'all', 'following', or 'bookmarks'
let currentEditingPostId = null;

// Pagination variables
let feedPage = 1;
let feedLimit = 10;
let loadingMorePosts = false;
let hasMorePosts = true;

/**
 * Format timestamps relative to current time
 */
function formatTime(dateString) {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now - date;
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHr = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHr / 24);

  if (diffSec < 60) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  if (diffHr < 24) return `${diffHr}h ago`;
  if (diffDay < 7) return `${diffDay}d ago`;
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

/**
 * Load feed posts based on active feed type
 */
async function loadFeed(feedType = activeFeedType, append = false) {
  activeFeedType = feedType;
  
  // Clear/reset pagination if it's a fresh load
  if (!append) {
    feedPage = 1;
    hasMorePosts = true;
  }

  if (loadingMorePosts) return;
  loadingMorePosts = true;

  const feedListContainer = document.getElementById('feed-posts');
  if (!feedListContainer) {
    loadingMorePosts = false;
    return;
  }

  // Reset the filter input on a fresh load of a different feed tab
  if (!append) {
    const filterInput = document.getElementById('feed-filter-input');
    if (filterInput) {
      filterInput.value = '';
      const clearBtn = document.getElementById('clear-filter-btn');
      if (clearBtn) clearBtn.style.display = 'none';
    }
  }

  if (!append) {
    // Show main loading spinner
    feedListContainer.innerHTML = `
      <div class="spinner-container">
        <div class="spinner"></div>
      </div>
    `;
  } else {
    // Show a smaller loading indicator at the bottom of the feed
    let loader = document.getElementById('feed-loading-indicator');
    if (!loader) {
      loader = document.createElement('div');
      loader.id = 'feed-loading-indicator';
      loader.style.cssText = 'text-align: center; padding: 16px; width: 100%;';
      loader.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin" style="color:var(--secondary-color); font-size:24px;"></i>';
      feedListContainer.appendChild(loader);
    }
  }

  try {
    let endpoint = '';
    if (feedType === 'bookmarks') {
      endpoint = '/posts?page=1&limit=1000'; // fetch all potential posts to filter bookmarked ones
    } else if (feedType === 'following') {
      endpoint = `/posts?feed=following&page=${feedPage}&limit=${feedLimit}`;
    } else {
      endpoint = `/posts?page=${feedPage}&limit=${feedLimit}`;
    }

    const data = await apiCall(endpoint);

    // Remove bottom loader indicator if present
    const loader = document.getElementById('feed-loading-indicator');
    if (loader) loader.remove();

    if (data.success) {
      let postsToRender = data.posts;

      if (feedType === 'bookmarks') {
        const bookmarkedIds = JSON.parse(localStorage.getItem('bookmarks') || '[]');
        postsToRender = data.posts.filter(p => bookmarkedIds.includes(p._id));
        hasMorePosts = false; // No paginated infinite scroll needed for bookmarks
      } else {
        if (data.pagination) {
          hasMorePosts = data.pagination.page < data.pagination.totalPages;
        } else {
          hasMorePosts = data.posts.length === feedLimit;
        }
      }

      renderPosts(postsToRender, feedListContainer, append);
    }
  } catch (error) {
    const loader = document.getElementById('feed-loading-indicator');
    if (loader) loader.remove();

    if (!append) {
      feedListContainer.innerHTML = `
        <div style="text-align: center; padding: 24px; color: var(--like-color);">
          <i class="fa-solid fa-triangle-exclamation" style="font-size: 24px; margin-bottom: 8px;"></i>
          <p>Failed to load posts feed: ${error.message}</p>
        </div>
      `;
    } else {
      if (window.showToast) window.showToast('Failed to load more posts', 'error');
    }
  } finally {
    loadingMorePosts = false;
  }
}

/**
 * Render list of posts inside the container
 */
function renderPosts(posts, container, append = false) {
  const currentUser = JSON.parse(localStorage.getItem('user'));
  if (!currentUser) return;

  if (!append && posts.length === 0) {
    container.innerHTML = `
      <div style="text-align: center; padding: 40px; color: var(--text-muted);">
        <i class="fa-regular fa-paper-plane" style="font-size: 32px; margin-bottom: 12px;"></i>
        <p>No posts to display yet.</p>
      </div>
    `;
    return;
  }

  if (!append) {
    container.innerHTML = '';
  }

  // Load bookmark IDs
  const bookmarkedIds = JSON.parse(localStorage.getItem('bookmarks') || '[]');

  posts.forEach((post) => {
    // Avoid rendering duplicate posts in the DOM
    if (document.getElementById(`post-${post._id}`)) {
      return;
    }

    const isOwner = post.user._id === currentUser._id;
    const isLiked = post.likes.includes(currentUser._id);
    const isBookmarked = bookmarkedIds.includes(post._id);
    const postDate = formatTime(post.createdAt);
    const likesText = post.likes.length === 1 ? '1 like' : `${post.likes.length} likes`;
    const commentsText = post.comments.length === 1 ? '1 comment' : `${post.comments.length} comments`;
    const hasImage = post.image ? true : false;

    const profilePath = `profile.html?username=${post.user.username}`;
    const userAvatar = window.resolveImagePath(post.user.profilePicture);
    const currentUserAvatar = window.resolveImagePath(currentUser.profilePicture);

    const postCard = document.createElement('div');
    postCard.className = 'post-card';
    postCard.id = `post-${post._id}`;

    postCard.innerHTML = `
      <div class="post-header">
        <div class="post-user-info">
          <img src="${userAvatar}" alt="${post.user.name}" onclick="window.location.href='${profilePath}'">
          <div class="post-user-details">
            <span class="post-user-name" onclick="window.location.href='${profilePath}'">${post.user.name}</span>
            <div class="post-meta-row">
              <span>@${post.user.username}</span>
              <span>•</span>
              <span>${postDate}</span>
            </div>
          </div>
        </div>
        ${isOwner ? `
          <div class="post-options-dropdown">
            <button class="post-options-btn" onclick="toggleDropdown('${post._id}')">
              <i class="fa-solid fa-ellipsis"></i>
            </button>
            <div class="dropdown-menu" id="dropdown-${post._id}">
              <button class="dropdown-item" onclick="openEditModal('${post._id}', \`${post.content.replace(/`/g, '\\`').replace(/\$/g, '\\$')}\`)">
                <i class="fa-regular fa-pen-to-square"></i> Edit
              </button>
              <button class="dropdown-item delete" onclick="handleDeletePost('${post._id}')">
                <i class="fa-regular fa-trash-can"></i> Delete
              </button>
            </div>
          </div>
        ` : ''}
      </div>

      <div class="post-content">${post.content}</div>
      ${hasImage ? `<img src="${window.resolveImagePath(post.image)}" class="post-image" alt="Post attachment">` : ''}

      <div class="post-stats">
        <span id="likes-count-${post._id}">${likesText}</span>
        <span id="comments-count-label-${post._id}" style="cursor: pointer;" onclick="toggleComments('${post._id}')">${commentsText}</span>
      </div>

      <div class="post-footer-actions">
        <button class="engagement-btn ${isLiked ? 'liked' : ''}" id="like-btn-${post._id}" onclick="handleLikeToggle('${post._id}')">
          <i class="${isLiked ? 'fa-solid' : 'fa-regular'} fa-heart"></i> Like
        </button>
        <button class="engagement-btn" onclick="toggleComments('${post._id}')">
          <i class="fa-regular fa-comment"></i> Comment
        </button>
        <button class="engagement-btn ${isBookmarked ? 'bookmarked' : ''}" id="bookmark-btn-${post._id}" onclick="handleBookmarkToggle('${post._id}')">
          <i class="${isBookmarked ? 'fa-solid' : 'fa-regular'} fa-bookmark"></i> Bookmark
        </button>
      </div>

      <div class="comments-section" id="comments-sec-${post._id}">
        <div class="comments-list" id="comments-list-${post._id}">
          <!-- Comments will load dynamically -->
        </div>
        <div class="comment-input-row">
          <img src="${currentUserAvatar}" alt="Your avatar">
          <form class="comment-input-container" onsubmit="handleCommentSubmit(event, '${post._id}')">
            <input type="text" placeholder="Write a comment..." id="comment-input-${post._id}">
            <button type="submit" class="comment-submit-btn">Post</button>
          </form>
        </div>
      </div>
    `;

    container.appendChild(postCard);
  });
}

/**
 * Dropdown Menu Toggles
 */
function toggleDropdown(postId) {
  const menu = document.getElementById(`dropdown-${postId}`);
  if (!menu) return;
  
  // Close any other open dropdowns first
  document.querySelectorAll('.dropdown-menu').forEach(d => {
    if (d.id !== `dropdown-${postId}`) d.classList.remove('show');
  });

  menu.classList.toggle('show');
}

// Close dropdowns on document click
document.addEventListener('click', (e) => {
  if (!e.target.closest('.post-options-dropdown')) {
    document.querySelectorAll('.dropdown-menu').forEach(menu => menu.classList.remove('show'));
  }
});

/**
 * Handle Like / Unlike with Optimistic Update
 */
async function handleLikeToggle(postId) {
  const likeBtn = document.getElementById(`like-btn-${postId}`);
  const countSpan = document.getElementById(`likes-count-${postId}`);
  if (!likeBtn || !countSpan) return;

  const isLiked = likeBtn.classList.contains('liked');
  let countVal = parseInt(countSpan.textContent) || 0;

  // 1. Optimistic Update (Immediate Response)
  if (isLiked) {
    likeBtn.classList.remove('liked');
    likeBtn.querySelector('i').className = 'fa-regular fa-heart';
    countVal = Math.max(0, countVal - 1);
  } else {
    likeBtn.classList.add('liked');
    likeBtn.querySelector('i').className = 'fa-solid fa-heart';
    countVal += 1;
  }
  countSpan.textContent = countVal === 1 ? '1 like' : `${countVal} likes`;

  // 2. Perform API request in background
  try {
    const endpoint = `/posts/${postId}/${isLiked ? 'unlike' : 'like'}`;
    const data = await apiCall(endpoint, { method: 'POST' });
    
    // Sync with actual server database counts
    countSpan.textContent = data.likesCount === 1 ? '1 like' : `${data.likesCount} likes`;
    if (!isLiked && window.showToast) {
      window.showToast('Post liked!', 'success');
    }
  } catch (error) {
    console.error('Like toggle error:', error.message);
    
    // Rollback changes on API failure
    if (isLiked) {
      likeBtn.classList.add('liked');
      likeBtn.querySelector('i').className = 'fa-solid fa-heart';
      countSpan.textContent = (countVal + 1) === 1 ? '1 like' : `${countVal + 1} likes`;
    } else {
      likeBtn.classList.remove('liked');
      likeBtn.querySelector('i').className = 'fa-regular fa-heart';
      countSpan.textContent = (countVal - 1) === 1 ? '1 like' : `${countVal - 1} likes`;
    }
    if (window.showToast) window.showToast('Failed to toggle like', 'error');
  }
}

/**
 * Comments section toggling
 */
async function toggleComments(postId) {
  const section = document.getElementById(`comments-sec-${postId}`);
  if (!section) return;

  const isVisible = window.getComputedStyle(section).display !== 'none';
  
  if (isVisible) {
    section.style.display = 'none';
  } else {
    section.style.display = 'block';
    loadComments(postId);
  }
}

/**
 * Load and display comments for a specific post
 */
async function loadComments(postId) {
  const list = document.getElementById(`comments-list-${postId}`);
  if (!list) return;

  list.innerHTML = `
    <div style="text-align:center; padding:10px;">
      <i class="fa-solid fa-circle-notch fa-spin" style="color:var(--secondary-color);"></i>
    </div>
  `;

  try {
    const data = await apiCall(`/posts/${postId}/comments`);
    if (data.success) {
      renderComments(postId, data.comments, list);
    }
  } catch (error) {
    list.innerHTML = `<p style="color:var(--like-color); font-size:12px;">Error: ${error.message}</p>`;
  }
}

/**
 * Render individual comment items
 */
function renderComments(postId, comments, container) {
  const currentUser = JSON.parse(localStorage.getItem('user'));
  if (!currentUser) return;

  if (comments.length === 0) {
    container.innerHTML = `<p style="color:var(--text-muted); font-size:12px; text-align:center; padding:12px;">No comments yet. Start the conversation!</p>`;
    return;
  }

  container.innerHTML = '';
  
  comments.forEach(comment => {
    const commentDate = formatTime(comment.createdAt);
    // User can delete their own comment, OR if they are the post owner (can delete all comments)
    // For simplicity, we check if comment user matches current user
    const isCommentOwner = comment.user._id === currentUser._id;
    
    const card = document.createElement('div');
    card.className = 'comment-card';
    card.id = `comment-${comment._id}`;

    // Profile page link
    const profilePath = `profile.html?username=${comment.user.username}`;

    card.innerHTML = `
      <img src="/${comment.user.profilePicture || 'uploads/default-avatar.png'}" alt="${comment.user.name}" onclick="window.location.href='${profilePath}'" style="cursor:pointer;">
      <div class="comment-bubble">
        <div class="comment-user-row">
          <span class="comment-username" onclick="window.location.href='${profilePath}'" style="cursor:pointer; hover:underline;">${comment.user.name}</span>
          <span class="comment-time">${commentDate}</span>
        </div>
        <div class="comment-content">${comment.content}</div>
      </div>
      ${isCommentOwner ? `
        <button class="comment-delete-btn" onclick="handleDeleteComment('${comment._id}', '${postId}')" title="Delete comment">
          <i class="fa-regular fa-trash-can"></i>
        </button>
      ` : ''}
    `;
    container.appendChild(card);
  });

  // Auto-scroll to bottom of comment box
  container.scrollTop = container.scrollHeight;
}

/**
 * Handle new comment submission
 */
async function handleCommentSubmit(e, postId) {
  e.preventDefault();
  const input = document.getElementById(`comment-input-${postId}`);
  if (!input || input.value.trim() === '') return;

  const content = input.value.trim();
  input.value = ''; // Clear input

  try {
    const data = await apiCall(`/posts/${postId}/comments`, {
      method: 'POST',
      body: { content }
    });

    if (data.success) {
      loadComments(postId);
      
      // Update comment count labels on page
      const countLabel = document.getElementById(`comments-count-label-${postId}`);
      if (countLabel) {
        // Fetch new post stats or increment locally
        const text = countLabel.textContent;
        const currentCount = parseInt(text) || 0;
        const nextCount = currentCount + 1;
        countLabel.textContent = nextCount === 1 ? '1 comment' : `${nextCount} comments`;
      }
      if (window.showToast) window.showToast('Comment added!', 'success');
    }
  } catch (error) {
    if (window.showToast) window.showToast(error.message, 'error');
  }
}

/**
 * Delete a comment
 */
async function handleDeleteComment(commentId, postId) {
  if (!confirm('Are you sure you want to delete this comment?')) return;

  try {
    const data = await apiCall(`/comments/${commentId}`, { method: 'DELETE' });
    if (data.success) {
      // Remove comment element
      const el = document.getElementById(`comment-${commentId}`);
      if (el) el.remove();

      // Decrement counts
      const countLabel = document.getElementById(`comments-count-label-${postId}`);
      if (countLabel) {
        const text = countLabel.textContent;
        const currentCount = parseInt(text) || 0;
        const nextCount = Math.max(0, currentCount - 1);
        countLabel.textContent = nextCount === 1 ? '1 comment' : `${nextCount} comments`;
      }
      if (window.showToast) window.showToast('Comment deleted', 'success');
    }
  } catch (error) {
    if (window.showToast) window.showToast(error.message, 'error');
  }
}

/**
 * Delete a post
 */
async function handleDeletePost(postId) {
  if (!confirm('Are you sure you want to delete this post? This will remove all associated comments.')) return;

  try {
    const data = await apiCall(`/posts/${postId}`, { method: 'DELETE' });
    if (data.success) {
      const el = document.getElementById(`post-${postId}`);
      if (el) el.remove();
      if (window.showToast) window.showToast('Post deleted successfully', 'success');
    }
  } catch (error) {
    if (window.showToast) window.showToast(error.message, 'error');
  }
}

/**
 * Open Edit Post modal
 */
function openEditModal(postId, content) {
  currentEditingPostId = postId;
  const modal = document.getElementById('edit-post-modal');
  const textarea = document.getElementById('edit-post-textarea');
  if (!modal || !textarea) return;

  textarea.value = content;
  modal.classList.add('show');
}

/**
 * Close Edit Post modal
 */
function closeEditModal() {
  currentEditingPostId = null;
  const modal = document.getElementById('edit-post-modal');
  if (modal) modal.classList.remove('show');
}

/**
 * Submit Post edits
 */
async function handleEditPostSubmit(e) {
  e.preventDefault();
  if (!currentEditingPostId) return;

  const textarea = document.getElementById('edit-post-textarea');
  if (!textarea || textarea.value.trim() === '') return;

  const content = textarea.value.trim();

  try {
    const data = await apiCall(`/posts/${currentEditingPostId}`, {
      method: 'PUT',
      body: { content }
    });

    if (data.success) {
      closeEditModal();
      
      // Update UI post content text directly
      const postCard = document.getElementById(`post-${currentEditingPostId}`);
      if (postCard) {
        const contentDiv = postCard.querySelector('.post-content');
        if (contentDiv) contentDiv.textContent = content;
      }
      if (window.showToast) window.showToast('Post updated successfully', 'success');
    }
  } catch (error) {
    if (window.showToast) window.showToast(error.message, 'error');
  }
}

/**
 * Create a new Post (accepts text and files)
 */
async function handleCreatePostSubmit(e) {
  e.preventDefault();

  const textarea = document.getElementById('post-textarea');
  const fileInput = document.getElementById('post-image-input');
  
  if (!textarea) return;
  if (textarea.value.trim() === '' && (!fileInput || fileInput.files.length === 0)) {
    if (window.showToast) window.showToast('Please add text content or an image', 'error');
    return;
  }

  const formData = new FormData();
  formData.append('content', textarea.value.trim());
  if (fileInput && fileInput.files[0]) {
    formData.append('image', fileInput.files[0]);
  }

  try {
    // Send FormData content
    const data = await apiCall('/posts', {
      method: 'POST',
      body: formData
    });

    if (data.success) {
      // Clear forms
      textarea.value = '';
      if (fileInput) fileInput.value = '';
      
      const previewContainer = document.getElementById('post-image-preview-container');
      if (previewContainer) previewContainer.style.display = 'none';

      if (window.showToast) window.showToast('Post created!', 'success');
      
      // Refresh feed
      loadFeed();
    }
  } catch (error) {
    if (window.showToast) window.showToast(error.message, 'error');
  }
}

// Preview uploaded post images on selection
function handlePostImageSelect(e) {
  const fileInput = e.target;
  const container = document.getElementById('post-image-preview-container');
  const img = document.getElementById('post-image-preview');

  if (!container || !img) return;

  if (fileInput.files && fileInput.files[0]) {
    const reader = new FileReader();
    reader.onload = function(evt) {
      img.src = evt.target.result;
      container.style.display = 'block';
    }
    reader.readAsDataURL(fileInput.files[0]);
  } else {
    container.style.display = 'none';
  }
}

function removePostImagePreview() {
  const fileInput = document.getElementById('post-image-input');
  const container = document.getElementById('post-image-preview-container');
  if (fileInput) fileInput.value = '';
  if (container) container.style.display = 'none';
}

// Attach event listeners on load
document.addEventListener('DOMContentLoaded', () => {
  // Load posts feed if feed list is present
  if (document.getElementById('feed-posts')) {
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('feed') === 'bookmarks') {
      loadFeed('bookmarks');
      setTimeout(() => {
        document.querySelectorAll('.nav-links .nav-item').forEach(el=>el.classList.remove('active'));
        const navBookmarks = document.getElementById('nav-bookmarks');
        if (navBookmarks) navBookmarks.classList.add('active');
        if (document.querySelector('.feed-title')) document.querySelector('.feed-title').textContent = 'Bookmarks';
      }, 200);
    } else {
      loadFeed();
    }
    
    // Tab toggles
    const tabAll = document.getElementById('tab-feed-all');
    const tabFollowing = document.getElementById('tab-feed-following');

    if (tabAll && tabFollowing) {
      tabAll.addEventListener('click', () => {
        tabAll.classList.add('active');
        tabFollowing.classList.remove('active');
        loadFeed('all');
      });

      tabFollowing.addEventListener('click', () => {
        tabFollowing.classList.add('active');
        tabAll.classList.remove('active');
        loadFeed('following');
      });
    }
  }

  // Create post form
  const createForm = document.getElementById('create-post-form');
  if (createForm) {
    createForm.addEventListener('submit', handleCreatePostSubmit);
  }

  const postImageInput = document.getElementById('post-image-input');
  if (postImageInput) {
    postImageInput.addEventListener('change', handlePostImageSelect);
  }

  const removeImgBtn = document.getElementById('remove-preview-btn');
  if (removeImgBtn) {
    removeImgBtn.addEventListener('click', removePostImagePreview);
  }

  // Edit post form
  const editForm = document.getElementById('edit-post-form');
  if (editForm) {
    editForm.addEventListener('submit', handleEditPostSubmit);
  }

  const closeEditBtn = document.getElementById('close-edit-modal-btn');
  if (closeEditBtn) {
    closeEditBtn.addEventListener('click', closeEditModal);
  }

  // Feed Filter input listener
  const filterInput = document.getElementById('feed-filter-input');
  if (filterInput) {
    filterInput.addEventListener('input', filterPosts);
  }

  // Scroll listener for infinite feed loading
  window.addEventListener('scroll', () => {
    if (activeFeedType === 'bookmarks') return;

    const { scrollTop, scrollHeight, clientHeight } = document.documentElement;
    if (scrollTop + clientHeight >= scrollHeight - 120) {
      if (hasMorePosts && !loadingMorePosts && document.getElementById('feed-posts')) {
        feedPage++;
        loadFeed(activeFeedType, true);
      }
    }
  });
});

/**
 * Filter posts in real-time by text, author name, or handle
 */
function filterPosts() {
  const filterInput = document.getElementById('feed-filter-input');
  if (!filterInput) return;

  const filterVal = filterInput.value.trim().toLowerCase();
  const clearBtn = document.getElementById('clear-filter-btn');
  
  if (clearBtn) {
    clearBtn.style.display = filterVal ? 'block' : 'none';
  }

  const postCards = document.querySelectorAll('.post-card');
  let matchCount = 0;

  postCards.forEach(card => {
    const textContent = (card.querySelector('.post-content')?.textContent || '').toLowerCase();
    const authorName = (card.querySelector('.post-user-name')?.textContent || '').toLowerCase();
    const authorHandle = (card.querySelector('.post-meta-row')?.textContent || '').toLowerCase();
    
    if (textContent.includes(filterVal) || authorName.includes(filterVal) || authorHandle.includes(filterVal)) {
      card.style.display = 'block';
      matchCount++;
    } else {
      card.style.display = 'none';
    }
  });

  // Display a notice if all posts are filtered out
  let noMatchMsg = document.getElementById('feed-no-match-message');
  if (filterVal && matchCount === 0) {
    if (!noMatchMsg) {
      noMatchMsg = document.createElement('div');
      noMatchMsg.id = 'feed-no-match-message';
      noMatchMsg.style.cssText = 'text-align: center; padding: 32px; color: var(--text-muted); font-size: 14px;';
      noMatchMsg.innerHTML = '<i class="fa-solid fa-magnifying-glass-minus" style="font-size:28px; margin-bottom:12px; display:block; color:var(--secondary-color);"></i>No posts match your filter criteria.';
      const feedContainer = document.getElementById('feed-posts') || document.getElementById('profile-posts-list');
      if (feedContainer) {
        feedContainer.appendChild(noMatchMsg);
      }
    }
  } else {
    if (noMatchMsg) {
      noMatchMsg.remove();
    }
  }
}

/**
 * Clear the current post filter and restore visibility
 */
function clearFeedFilter() {
  const input = document.getElementById('feed-filter-input');
  if (input) {
    input.value = '';
    filterPosts();
  }
}

/**
 * Toggle bookmark status of a post locally
 */
function handleBookmarkToggle(postId) {
  const bookmarkBtn = document.getElementById(`bookmark-btn-${postId}`);
  if (!bookmarkBtn) return;

  let bookmarkedIds = JSON.parse(localStorage.getItem('bookmarks') || '[]');
  const isBookmarked = bookmarkedIds.includes(postId);

  if (isBookmarked) {
    // Unbookmark
    bookmarkedIds = bookmarkedIds.filter(id => id !== postId);
    bookmarkBtn.classList.remove('bookmarked');
    bookmarkBtn.querySelector('i').className = 'fa-regular fa-bookmark';
    if (window.showToast) window.showToast('Bookmark removed', 'info');
    
    // If we're on the bookmarks tab, remove the card immediately from the feed
    if (activeFeedType === 'bookmarks') {
      const card = document.getElementById(`post-${postId}`);
      if (card) card.remove();
    }
  } else {
    // Bookmark
    bookmarkedIds.push(postId);
    bookmarkBtn.classList.add('bookmarked');
    bookmarkBtn.querySelector('i').className = 'fa-solid fa-bookmark';
    if (window.showToast) window.showToast('Post bookmarked!', 'success');
  }

  localStorage.setItem('bookmarks', JSON.stringify(bookmarkedIds));
}

// Expose functions globally
window.filterPosts = filterPosts;
window.clearFeedFilter = clearFeedFilter;
window.handleBookmarkToggle = handleBookmarkToggle;

