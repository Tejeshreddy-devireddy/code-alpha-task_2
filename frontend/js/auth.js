// Authentication Logic for ConnectHub

/**
 * Handle user registration submission
 */
async function handleRegister(e) {
  e.preventDefault();
  
  const name = document.getElementById('name').value.trim();
  const username = document.getElementById('username').value.trim();
  const email = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value;
  const errorMsg = document.getElementById('error-msg');

  if (!name || !username || !email || !password) {
    showError('All fields are required');
    return;
  }

  if (password.length < 6) {
    showError('Password must be at least 6 characters');
    return;
  }

  hideError();

  try {
    const data = await apiCall('/auth/register', {
      method: 'POST',
      body: { name, username, email, password }
    });

    if (data.success) {
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      // Toast notification helper is global in main.js
      if (window.showToast) window.showToast('Registration successful! Welcome.', 'success');
      
      // Redirect to home page
      setTimeout(() => {
        window.location.href = 'index.html';
      }, 1000);
    }
  } catch (error) {
    showError(error.message);
  }
}

/**
 * Handle user login submission
 */
async function handleLogin(e) {
  e.preventDefault();
  
  const loginCredential = document.getElementById('loginCredential').value.trim();
  const password = document.getElementById('password').value;
  const errorMsg = document.getElementById('error-msg');

  if (!loginCredential || !password) {
    showError('Please fill in all fields');
    return;
  }

  hideError();

  try {
    const data = await apiCall('/auth/login', {
      method: 'POST',
      body: { loginCredential, password }
    });

    if (data.success) {
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      if (window.showToast) window.showToast('Welcome back to ConnectHub!', 'success');
      
      // Redirect to home page
      setTimeout(() => {
        window.location.href = 'index.html';
      }, 1000);
    }
  } catch (error) {
    showError(error.message);
  }
}

/**
 * Handle user logout
 */
async function handleLogout() {
  try {
    await apiCall('/auth/logout');
  } catch (error) {
    console.error('Logout endpoint error:', error.message);
  } finally {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    
    window.location.href = 'login.html';
  }
}

// Error UI helpers
function showError(message) {
  const errorElement = document.getElementById('error-msg');
  if (errorElement) {
    errorElement.innerText = message;
    errorElement.style.display = 'block';
  }
}

function hideError() {
  const errorElement = document.getElementById('error-msg');
  if (errorElement) {
    errorElement.style.display = 'none';
  }
}

/**
 * Check if the user is authenticated and handle proper redirection
 */
function checkAuth() {
  const token = localStorage.getItem('token');
  const path = window.location.pathname;
  const isAuthPage = path.includes('login.html') || path.includes('register.html');
  const isHomePage = path.endsWith('index.html') || path.endsWith('/') || path === '';

  if (token && isAuthPage) {
    window.location.href = 'index.html';
  } else if (!token && !isAuthPage && !isHomePage) {
    window.location.href = 'login.html';
  }
}

// Sync execution of auth check
checkAuth();

// Attach event listeners when the page finishes loading
document.addEventListener('DOMContentLoaded', () => {
  const loginForm = document.getElementById('login-form');
  if (loginForm) {
    loginForm.addEventListener('submit', handleLogin);
  }

  const registerForm = document.getElementById('register-form');
  if (registerForm) {
    registerForm.addEventListener('submit', handleRegister);
  }

  // Sidebar or main menu logouts
  const logoutBtn = document.getElementById('logout-btn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', (e) => {
      e.preventDefault();
      handleLogout();
    });
  }

  const logoutBtnMobile = document.getElementById('logout-btn-mobile');
  if (logoutBtnMobile) {
    logoutBtnMobile.addEventListener('click', (e) => {
      e.preventDefault();
      handleLogout();
    });
  }
});
