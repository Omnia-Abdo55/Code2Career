// API Configuration
const API_BASE_URL = 'http://localhost:5000';

// Auth state management with real API
const auth = {
  user: null,
  token: null,

 init() {
    const storedToken = localStorage.getItem('token');
    const storedUser = localStorage.getItem('user');
    const storedProfile = localStorage.getItem('profile');

    if (storedToken && storedUser) {
        this.token = storedToken;
        this.user = JSON.parse(storedUser);
        
        this.profile = storedProfile 
            ? JSON.parse(storedProfile) 
            : this.user;
    }

    this.updateUI();
},

  async signUp(email, password, accountType, metadata) {
    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/signup`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          email,
          password,
          accountType,
          ...metadata
        })
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        return { error: { message: errData.error || errData.message || 'Sign up failed. Please try again.' } };
      }

      const data = await response.json();

      this.token = data.token;
      this.user = data.user;
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      localStorage.setItem('profile', JSON.stringify(data.user));
      this.profile = data.user;
      this.updateUI();
      return { error: null, data };
    } catch (error) {
      console.error('Signup error:', error);
      if (!navigator.onLine) {
        return { error: { message: 'You are offline. Please check your internet connection and try again.' } };
      }
      return { error: { message: 'Cannot connect to server. Please ensure the backend is running on port 5000.' } };
    }
  },

  async signIn(email, password) {
    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ email, password })
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        return { error: { message: errData.error || errData.message || 'Invalid email or password.' } };
      }

      const data = await response.json();

      this.token = data.token;
      this.user = data.user;
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      localStorage.setItem('profile', JSON.stringify(data.user));
      this.profile = data.user;

      this.updateUI();
      return { error: null, data };
    } catch (error) {
      console.error('Login error:', error);
      if (!navigator.onLine) {
        return { error: { message: 'You are offline. Please check your internet connection.' } };
      }
      return { error: { message: 'Cannot connect to server. Please ensure the backend is running on port 5000.' } };
    }
  },

  async signOut() {
    try {
      if (this.token) {
        await fetch(`${API_BASE_URL}/api/auth/logout`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${this.token}`
          }
        });
      }
    } catch (error) {
      console.error('Logout error:', error);
    }

    this.user = null;
    this.token = null;
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    this.updateUI();
    window.location.href = window.location.pathname.includes('/pages/') ? '../index.html' : 'index.html';
  },

  async getMe() {
    if (!this.token) return null;

    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/me`, {
        headers: {
          'Authorization': `Bearer ${this.token}`
        }
      });

      if (!response.ok) {
        // Token invalid, clear auth
        this.signOut();
        return null;
      }

      const data = await response.json();
      this.user = data.user;
      localStorage.setItem('user', JSON.stringify(data.user));
      return data.user;
    } catch (error) {
      console.error('Get user error:', error);
      return null;
    }
  },

  updateUI() {
    // Update navbar based on auth state
    const navbars = document.querySelectorAll('.navbar');
    navbars.forEach(navbar => {
      const userSection = navbar.querySelector('.navbar-user');
      const guestSection = navbar.querySelector('.navbar-guest');

      if (this.user && this.token) {
        if (userSection) userSection.style.display = 'flex';
        if (guestSection) guestSection.style.display = 'none';

        const userName = navbar.querySelector('.user-name');
        if (userName) {
          userName.textContent = this.user.fullName || this.user.companyName || 'Account';
        }
      } else {
        if (userSection) userSection.style.display = 'none';
        if (guestSection) guestSection.style.display = 'flex';
      }
    });

    // Start notification polling when logged in
    if (this.user && this.token && typeof startNotificationPolling === 'function') {
      startNotificationPolling();
    }
  }
};

// Toast notifications
const toast = {
  show(message, type = 'info') {
    const toastEl = document.createElement('div');
    toastEl.className = `toast toast-${type}`;
    toastEl.textContent = message;
    toastEl.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      background: hsl(var(--card));
      color: hsl(var(--foreground));
      padding: 1rem 1.5rem;
      border-radius: var(--radius);
      box-shadow: var(--shadow-elevated);
      z-index: 1000;
      animation: fade-in-up 0.3s ease-out;
      border: 1px solid hsl(var(--border));
    `;

    // Add colors based on type
    if (type === 'success') {
      toastEl.style.background = 'hsl(142, 76%, 36%)';
      toastEl.style.color = 'white';
    } else if (type === 'error') {
      toastEl.style.background = 'hsl(0, 84%, 60%)';
      toastEl.style.color = 'white';
    }

    document.body.appendChild(toastEl);

    setTimeout(() => {
      toastEl.style.animation = 'fade-in-up 0.3s ease-out reverse';
      setTimeout(() => toastEl.remove(), 300);
    }, 3000);
  }
};

// Mobile menu toggle
function initMobileMenu() {
  const menuButtons = document.querySelectorAll('.mobile-menu-btn');
  menuButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const navbar = btn.closest('.navbar');
      const menu = navbar?.querySelector('.mobile-menu');
      if (menu) {
        menu.classList.toggle('open');
      }
    });
  });
}

// Dropdown toggle
function initDropdowns() {
  document.addEventListener('click', (e) => {
    const dropdownBtn = e.target.closest('.dropdown-btn');
    if (dropdownBtn) {
      e.stopPropagation();
      const dropdown = dropdownBtn.closest('.dropdown');
      const menu = dropdown?.querySelector('.dropdown-menu');
      if (menu) {
        // Close all other dropdowns
        document.querySelectorAll('.dropdown-menu').forEach(otherMenu => {
          if (otherMenu !== menu) {
            otherMenu.classList.remove('open');
          }
        });
        menu.classList.toggle('open');
      }
    } else {
      // Close all dropdowns when clicking outside
      document.querySelectorAll('.dropdown-menu').forEach(menu => {
        menu.classList.remove('open');
      });
    }
  });
}

// Form handlers
function handleLogin(e) {
  e.preventDefault();
  const form = e.target;
  const email = form.querySelector('[name="email"]').value;
  const password = form.querySelector('[name="password"]').value;
  const submitBtn = form.querySelector('button[type="submit"]');

  submitBtn.disabled = true;
  submitBtn.textContent = 'Signing in...';

  auth.signIn(email, password).then(({ error, data }) => {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Sign In';

    if (error) {
      toast.show(error.message, 'error');
    } else {
      toast.show('Welcome back!', 'success');
      setTimeout(() => {
        // Redirect based on account type
        if (data.user.accountType === 'student') {
          window.location.href = "pages/student-home.html";
        } else if (data.user.accountType === 'company') {
          window.location.href = "pages/company-home.html";
        } else {
          window.location.href = "index.html";
        }
      }, 300);
    }
  });
}

function handleSignUp(e) {
  e.preventDefault();
  const form = e.target;
  const accountType = form.dataset.accountType;
  const submitBtn = form.querySelector('button[type="submit"]');

  submitBtn.disabled = true;
  submitBtn.textContent = 'Creating Account...';

  let email, password, metadata;

  if (accountType === 'student') {
    email = form.querySelector('[name="email"]').value;
    password = form.querySelector('[name="password"]').value;
    const confirmPassword = form.querySelector('[name="confirmPassword"]').value;

    if (password !== confirmPassword) {
      toast.show("Passwords don't match", 'error');
      submitBtn.disabled = false;
      submitBtn.textContent = 'Create Account';
      return;
    }

    if (password.length < 6) {
      toast.show('Password must be at least 6 characters', 'error');
      submitBtn.disabled = false;
      submitBtn.textContent = 'Create Account';
      return;
    }

    metadata = {
      fullName: form.querySelector('[name="fullName"]').value,
      university: form.querySelector('[name="university"]').value,
      major: form.querySelector('[name="major"]').value,
      graduationYear: parseInt(form.querySelector('[name="graduationYear"]').value),
      phone: form.querySelector('[name="phone"]').value || null,
      aboutYou: form.querySelector('[name="favoriteSubject"]').value // NEW: Get the "about you" field
    };
  } else {
    email = form.querySelector('[name="email"]').value;
    password = form.querySelector('[name="password"]').value;
    const confirmPassword = form.querySelector('[name="confirmPassword"]').value;

    if (password !== confirmPassword) {
      toast.show("Passwords don't match", 'error');
      submitBtn.disabled = false;
      submitBtn.textContent = 'Create Company Account';
      return;
    }

    if (password.length < 6) {
      toast.show('Password must be at least 6 characters', 'error');
      submitBtn.disabled = false;
      submitBtn.textContent = 'Create Company Account';
      return;
    }

    metadata = {
      contactPerson: form.querySelector('[name="contactPerson"]').value,
      companyName: form.querySelector('[name="companyName"]').value,
      industryType: form.querySelector('[name="industryType"]').value,
      companySize: form.querySelector('[name="companySize"]').value,
      website: form.querySelector('[name="website"]').value || null,
      businessType: form.querySelector('[name="businessType"]').value,
      location: form.querySelector('[name="location"]').value,
      phone: form.querySelector('[name="phone"]').value,
      description: form.querySelector('[name="description"]')?.value || null
    };
  }

  auth.signUp(email, password, accountType, metadata).then(({ error, data }) => {
    submitBtn.disabled = false;
    submitBtn.textContent = accountType === 'student' ? 'Create Account' : 'Create Company Account';

    if (error) {
      toast.show(error.message, 'error');
    } else {
      toast.show('Account created! Welcome to Code to Career!', 'success');

      setTimeout(() => {
        if (accountType === 'student') {
          window.location.href = "pages/student-home.html";
        } else {
          window.location.href = "pages/company-home.html";
        }
      }, 800);
    }
  });
}

function handleForgotPassword(e) {
  e.preventDefault();
  const form = e.target;
  const email = form.querySelector('[name="email"]').value;
  const submitBtn = form.querySelector('button[type="submit"]');

  submitBtn.disabled = true;
  submitBtn.textContent = 'Sending...';

  // Placeholder - simulate API call
  setTimeout(() => {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Send Reset Link';
    form.style.display = 'none';
    const successMsg = form.parentElement.querySelector('.success-message');
    if (successMsg) {
      successMsg.style.display = 'block';
      successMsg.querySelector('.email-display').textContent = email;
    }
  }, 1000);
}

// Initialize page-specific functionality
function initPage() {
  initMobileMenu();
  initDropdowns();
  auth.updateUI();

  // Initialize forms
  const loginForm = document.querySelector('form[data-form="login"]');
  if (loginForm) {
    loginForm.addEventListener('submit', handleLogin);
  }

  const signUpForms = document.querySelectorAll('form[data-form="signup"]');
  signUpForms.forEach(form => {
    form.addEventListener('submit', handleSignUp);
  });

  const forgotPasswordForm = document.querySelector('form[data-form="forgot-password"]');
  if (forgotPasswordForm) {
    forgotPasswordForm.addEventListener('submit', handleForgotPassword);
  }

  // Update active nav link
  const currentPage = window.location.pathname.split('/').pop() || 'index.html';

  document.querySelectorAll('.navbar-link').forEach(link => {
    const href = link.getAttribute('href');

    if (!href) return;

    const linkPage = href.split('/').pop();

    if (linkPage === currentPage) {
      link.classList.add('active');
    } else {
      link.classList.remove('active');
    }
  });
}

// Initialize auth immediately so it's ready for inline scripts
let notificationCount = 0;
let notificationInterval = null;
auth.init();

// Initialize page-specific logic on DOMContentLoaded
document.addEventListener('DOMContentLoaded', () => {
  initPage();

  // Set up sign out button
  const signOutBtn = document.getElementById('signOutBtn');
  if (signOutBtn) {
    signOutBtn.addEventListener('click', (e) => {
      e.preventDefault();
      auth.signOut();
    });
  }

  // Inject theme toggle buttons into all navbars
  const currentTheme = localStorage.getItem('theme') || 'dark';
  document.querySelectorAll('.navbar-user').forEach(container => {
    if (!container.querySelector('.theme-toggle-btn')) {
      const themeBtn = document.createElement('button');
      themeBtn.className = 'theme-toggle-btn btn btn-ghost';
      themeBtn.style.cssText = 'display:flex;align-items:center;gap:0.25rem;padding:0.5rem;font-size:1rem;background:transparent;border:none;cursor:pointer;border-radius:var(--radius);color:hsl(var(--muted-foreground));';
      themeBtn.innerHTML = currentTheme === 'light' ? '🌙' : '☀️';
      themeBtn.title = currentTheme === 'light' ? 'Switch to dark mode' : 'Switch to light mode';
      themeBtn.onclick = toggleTheme;
      container.prepend(themeBtn);
    }
  });
});

// Character counter for favorite subject textarea
function updateCharCount(textarea) {
  const charCount = document.getElementById('charCount');
  const currentLength = textarea.value.length;
  const maxLength = textarea.getAttribute('maxlength');
  charCount.textContent = `${currentLength}/${maxLength}`;

  // Change color when approaching limit
  if (currentLength > maxLength * 0.9) {
    charCount.style.color = 'hsl(var(--destructive))';
  } else if (currentLength > maxLength * 0.7) {
    charCount.style.color = 'hsl(var(--accent))';
  } else {
    charCount.style.color = 'hsl(var(--muted-foreground))';
  }
}

// ── Theme Toggle ──
function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  localStorage.setItem('theme', theme);
  const icons = document.querySelectorAll('.theme-toggle-icon');
  icons.forEach(icon => {
    icon.textContent = theme === 'light' ? '🌙' : '☀️';
  });
}

function toggleTheme() {
  const current = document.documentElement.dataset.theme || 'dark';
  const next = current === 'light' ? 'dark' : 'light';
  applyTheme(next);
  document.querySelectorAll('.theme-toggle-btn').forEach(btn => {
    btn.innerHTML = next === 'light' ? '🌙' : '☀️';
    btn.title = next === 'light' ? 'Switch to dark mode' : 'Switch to light mode';
  });
}

// Init theme on load
(function initTheme() {
  const saved = localStorage.getItem('theme');
  if (saved === 'light') {
    document.documentElement.dataset.theme = 'light';
  }
})();

// Export auth and toast globally
window.auth = auth;
window.toast = toast;
window.API_BASE_URL = API_BASE_URL;
window.toggleTheme = toggleTheme;


// ✅ Sync profile with backend
async function syncProfileWithBackend() {
    if (!auth.token) return;

    try {
        const response = await fetch(`${API_BASE_URL}/api/profile`, {
            headers: {
                'Authorization': `Bearer ${auth.token}`
            }
        });

        if (response.ok) {
            const data = await response.json();
            auth.profile = data.profile;
            localStorage.setItem('profile', JSON.stringify(data.profile));
            // Also sync user localStorage with fresh data
            if (data.profile) {
                const user = JSON.parse(localStorage.getItem('user') || '{}');
                user.fullName = data.profile.fullName || user.fullName;
                user.university = data.profile.university || user.university;
                user.major = data.profile.major || user.major;
                user.graduationYear = data.profile.graduationYear || user.graduationYear;
                user.phone = data.profile.phone || user.phone;
                user.quizCompleted = data.profile.quizCompleted != null ? data.profile.quizCompleted : user.quizCompleted;
                user.recommendedTrack = data.profile.recommendedTrack || user.recommendedTrack;
                user.lastInterviewScore = data.profile.lastInterviewScore != null ? data.profile.lastInterviewScore : user.lastInterviewScore;
                user.isOnWorkHub = data.profile.isOnWorkHub != null ? data.profile.isOnWorkHub : user.isOnWorkHub;
                user.workHubUploadedAt = data.profile.workHubUploadedAt || user.workHubUploadedAt;
                localStorage.setItem('user', JSON.stringify(user));
                auth.user = user;
            }
        }
    } catch (error) {
        console.log('Could not sync profile:', error);
    }
}

//  Save profile to backend
async function saveProfileToBackend(profileData) {
    if (!auth.token) return false;

    try {
        const response = await fetch(`${API_BASE_URL}/api/profile`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${auth.token}`
            },
            body: JSON.stringify(profileData)
        });

        if (response.ok) {
            const data = await response.json();
            auth.profile = data.profile;
            localStorage.setItem('profile', JSON.stringify(data.profile));
            return true;
        }
        return false;
    } catch (error) {
        console.log('Could not save profile:', error);
        return false;
    }
}

// Make available globally
window.syncProfileWithBackend = syncProfileWithBackend;
window.saveProfileToBackend = saveProfileToBackend;

/* ─────────────────────────────────────
   Notifications
───────────────────────────────────── */

async function fetchNotifications() {
    if (!auth.token) return [];
    try {
        const res = await fetch(`${API_BASE_URL}/api/profile/notifications`, {
            headers: { 'Authorization': `Bearer ${auth.token}` }
        });
        if (!res.ok) return [];
        const data = await res.json();
        return data.notifications || [];
    } catch {
        return [];
    }
}

async function markNotificationRead(id) {
    if (!auth.token) return;
    try {
        await fetch(`${API_BASE_URL}/api/profile/notifications/${id}/read`, {
            method: 'PUT',
            headers: { 'Authorization': `Bearer ${auth.token}` }
        });
    } catch {}
}

function injectNotificationBell() {
    const userSections = document.querySelectorAll('.navbar-user');
    userSections.forEach(section => {
        if (section.querySelector('.notification-bell')) return; // already injected
        const bell = document.createElement('div');
        bell.className = 'notification-bell';
        bell.innerHTML = `
            <button class="bell-btn" onclick="toggleNotifications(event)">
                <svg width="18" height="18" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"/>
                </svg>
                <span class="bell-badge" style="display:none">0</span>
            </button>
            <div class="notif-dropdown" style="display:none">
                <div class="notif-header">
                    <span>Notifications</span>
                    <span class="notif-count"></span>
                </div>
                <div class="notif-list"></div>
            </div>
        `;
        section.insertBefore(bell, section.firstChild);
    });
    updateNotificationDisplay();
}

async function updateNotificationDisplay() {
    const notifs = await fetchNotifications();
    const unread = notifs.filter(n => !n.read).length;
    notificationCount = unread;

    document.querySelectorAll('.bell-badge').forEach(b => {
        b.textContent = unread;
        b.style.display = unread > 0 ? 'flex' : 'none';
    });

    const list = document.querySelector('.notif-list');
    if (!list) return;

    const count = document.querySelector('.notif-count');
    if (count) count.textContent = `${notifs.length} total`;

    if (notifs.length === 0) {
        list.innerHTML = '<div class="notif-empty">No notifications yet</div>';
    } else {
        list.innerHTML = notifs.map(n => `
            <div class="notif-item ${n.read ? '' : 'unread'}" onclick="clickNotification('${n._id}')">
                <div class="notif-icon ${n.type}">
                    ${n.type === 'hire' ? '<svg width="14" height="14" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg>' :
                      n.type === 'connection' ? '<svg width="14" height="14" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"/></svg>' :
                      '<svg width="14" height="14" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>'}
                </div>
                <div class="notif-content">
                    <div class="notif-title">${n.title}</div>
                    <div class="notif-msg">${n.message}</div>
                    <div class="notif-time">${formatNotifTime(n.createdAt)}</div>
                </div>
            </div>
        `).join('');
    }
}

function formatNotifTime(dateStr) {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    const now = new Date();
    const diff = Math.floor((now - d) / 1000);
    if (diff < 60) return 'Just now';
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function toggleNotifications(event) {
    event.stopPropagation();
    const dropdown = document.querySelector('.notif-dropdown');
    if (!dropdown) return;
    const isOpen = dropdown.style.display === 'block';
    dropdown.style.display = isOpen ? 'none' : 'block';
    if (!isOpen) updateNotificationDisplay();
}

async function clickNotification(id) {
    await markNotificationRead(id);
    updateNotificationDisplay();
}

// Close notification dropdown on outside click
document.addEventListener('click', () => {
    document.querySelectorAll('.notif-dropdown').forEach(d => d.style.display = 'none');
});

// Start notification polling
function startNotificationPolling() {
    injectNotificationBell();
    // Fetch immediately
    if (auth.token) updateNotificationDisplay();
    // Then poll every 30s
    if (!notificationInterval) {
        notificationInterval = setInterval(() => {
            if (auth.token) updateNotificationDisplay();
        }, 30000);
    }
}

window.fetchNotifications = fetchNotifications;
window.markNotificationRead = markNotificationRead;
window.toggleNotifications = toggleNotifications;
window.startNotificationPolling = startNotificationPolling;

// Toggle WorkHub visibility
async function toggleWorkHub() {
    if (!auth.token) return false;

    try {
        const response = await fetch(`${API_BASE_URL}/api/cv/workhub`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${auth.token}`
            }
        });

        if (response.ok) {
            const data = await response.json();
            return data;
        }
        return null;
    } catch (error) {
        console.log('Toggle WorkHub error:', error);
        return null;
    }
}
window.toggleWorkHub = toggleWorkHub;

// Hire a candidate
async function hireCandidate(candidateId) {
    const res = await fetch(`${API_BASE_URL}/api/company/hire`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${auth.token}`
        },
        body: JSON.stringify({ candidateId })
    });
    if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Failed to hire candidate');
    }
    return res.json();
}

// Get candidates for company
// Connect with a candidate
async function connectCandidate(candidateId) {
    const res = await fetch(`${API_BASE_URL}/api/company/connect`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${auth.token}`
        },
        body: JSON.stringify({ candidateId })
    });
    if (!res.ok) throw new Error('Failed to connect');
    return res.json();
}

// Get company preferences
async function getPreferences() {
    const res = await fetch(`${API_BASE_URL}/api/company/preferences`, {
        headers: { 'Authorization': `Bearer ${auth.token}` }
    });
    return res.json();
}

// Set company preferences
async function setPreferences(preferredTracks, preferredSkills, industry) {
    const res = await fetch(`${API_BASE_URL}/api/company/preferences`, {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${auth.token}`
        },
        body: JSON.stringify({ preferredTracks, preferredSkills, industry })
    });
    return res.json();
}

// Get company hire history
async function getHires() {
    const res = await fetch(`${API_BASE_URL}/api/company/hires`, {
        headers: { 'Authorization': `Bearer ${auth.token}` }
    });
    return res.json();
}

// Get recommendations
async function getRecommendations(limit = 6) {
    const res = await fetch(`${API_BASE_URL}/api/recommendations/candidates?limit=${limit}`, {
        headers: { 'Authorization': `Bearer ${auth.token}` }
    });
    return res.json();
}

// Get candidates (with optional filters)
async function getCandidates({ search, track, year, rating, page = 1, limit = 6 } = {}) {
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (track) params.set('track', track);
    if (year) params.set('year', year);
    if (rating) params.set('rating', rating);
    params.set('page', page);
    params.set('limit', limit);

    const res = await fetch(`${API_BASE_URL}/api/company/candidates?${params}`, {
        headers: { 'Authorization': `Bearer ${auth.token}` }
    });
    return res.json();
}

// Expose functions on window
window.hireCandidate = hireCandidate;
window.connectCandidate = connectCandidate;
window.getPreferences = getPreferences;
window.setPreferences = setPreferences;
window.getHires = getHires;
window.getRecommendations = getRecommendations;
window.getCandidates = getCandidates;