// Core API fetch wrapper for ConnectHub

// Theme Initialization (Immediate on load to prevent flash of light theme)
(function() {
  const savedTheme = localStorage.getItem('theme') || 'light';
  if (savedTheme === 'dark') {
    document.body.classList.add('dark-mode');
  }
})();

// Dynamic API URL Resolution for local development (supports Live Server on port 5500, etc.)
const BACKEND_PORT = 5050;
const API_URL = (window.location.protocol === 'file:' || (window.location.hostname === 'localhost' && window.location.port !== String(BACKEND_PORT) && window.location.port !== ''))
  ? `http://localhost:${BACKEND_PORT}/api`
  : '/api';
window.API_URL = API_URL;

/**
 * Safe Image Path Resolution helper to prevent double slashes or missing uploads folder prefixes
 */
function resolveImagePath(path) {
  if (!path) return '/uploads/default-avatar.png';
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  
  // Clean any leading slashes
  const cleanPath = path.replace(/^\/+/, '');
  
  // Ensure it starts with uploads/
  if (!cleanPath.startsWith('uploads/')) {
    return '/uploads/' + cleanPath;
  }
  
  return '/' + cleanPath;
}
window.resolveImagePath = resolveImagePath;

/**
 * Perform an authenticated API call
 * @param {string} endpoint - API path (e.g. '/auth/login')
 * @param {object} options - Fetch options (method, body, headers, etc.)
 * @returns {Promise<object>} Response data JSON
 */
async function apiCall(endpoint, options = {}) {
  const token = localStorage.getItem('token');
  const headers = {};

  // Add JWT Authorization header if available
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  // Handle Request Body
  let body = options.body;
  // If body is FormData (for image upload), don't set Content-Type header
  // (the browser needs to automatically set the boundary)
  if (body && !(body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(body);
  }

  const config = {
    method: options.method || 'GET',
    headers: { ...headers, ...options.headers },
    body,
  };

  try {
    const response = await fetch(`${API_URL}${endpoint}`, config);
    const data = await response.json();

    if (!response.ok) {
      // Handle Unauthorized status
      if (response.status === 401) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');

        const currentPath = window.location.pathname;
        
        // Only redirect if not already on the login or register pages
        if (!currentPath.includes('login.html') && !currentPath.includes('register.html')) {
          window.location.href = 'login.html';
        }
      }
      throw new Error(data.message || 'API request failed');
    }

    return data;
  } catch (error) {
    console.error(`API Call error on ${endpoint}:`, error.message);
    throw error;
  }
}
window.apiCall = apiCall;
