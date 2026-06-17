// Student Profile JavaScript

let isEditing = false;
let originalData = {};

function loadProfile() {
  // Sync fresh data from backend first
  if (window.syncProfileWithBackend && auth.token) {
    window.syncProfileWithBackend().then(() => {
      populateFromAuth();
    }).catch(() => {
      populateFromAuth();
    });
  } else {
    populateFromAuth();
  }
}

function getTrackName(profile) {
  if (!profile) return '';
  if (profile.recommendedTrack && typeof profile.recommendedTrack === 'object' && profile.recommendedTrack.name) {
    return profile.recommendedTrack.name;
  }
  return '';
}

function populateFromAuth() {
  const profile = auth.profile || {};
  const user = auth.user || {};
  const trackName = getTrackName(profile);
  
  originalData = {
    fullName: profile.fullName || '',
    email: profile.email || user.email || '',
    phone: profile.phone || '',
    university: profile.university || '',
    major: profile.major || trackName || '',
    graduationYear: profile.graduationYear || '',
  };
  
  document.getElementById('profile-name').textContent = originalData.fullName || 'Student';
  renderProfile();
}

function renderProfile() {
  const fields = [
    { key: 'fullName', label: 'Full Name', icon: 'user', placeholder: 'Enter your full name' },
    { key: 'email', label: 'Email', icon: 'mail', readonly: true },
    { key: 'phone', label: 'Phone (WhatsApp)', icon: 'phone', placeholder: 'e.g. 201234567890' },
    { key: 'university', label: 'University', icon: 'graduation', placeholder: 'Enter your university' },
    { key: 'major', label: 'Major', icon: 'book', placeholder: 'Enter your major' },
    { key: 'graduationYear', label: 'Graduation Year', icon: 'calendar', placeholder: 'e.g. 2025' },
  ];
  
  const container = document.getElementById('profile-fields');
  container.innerHTML = fields.map(field => {
    const value = originalData[field.key] || 'Not set';
    const isReadonly = field.readonly || !isEditing;
    
    return `
      <div class="flex items-center gap-4 p-4 rounded-lg bg-muted/50 border border-border">
        <div class="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
          ${getIconSVG(field.icon)}
        </div>
        <div class="flex-1">
          <label class="text-sm text-muted-foreground">${field.label}</label>
          ${isEditing && !field.readonly ? `
            <input type="text" id="field-${field.key}" class="input mt-1" 
                   value="${originalData[field.key] || ''}" 
                   placeholder="${field.placeholder || ''}">
          ` : `
            <p class="font-medium mt-1">${value}</p>
          `}
        </div>
      </div>
    `;
  }).join('');
  
  if (!isEditing && !originalData.phone) {
    document.getElementById('phone-warning').style.display = 'block';
  } else {
    document.getElementById('phone-warning').style.display = 'none';
  }
}

function getIconSVG(icon) {
  const icons = {
    user: '<svg class="w-5 h-5 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"></path></svg>',
    mail: '<svg class="w-5 h-5 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"></path></svg>',
    phone: '<svg class="w-5 h-5 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"></path></svg>',
    graduation: '<svg class="w-5 h-5 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 14l9-5-9-5-9 5 9 5z"></path><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z"></path></svg>',
    book: '<svg class="w-5 h-5 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"></path></svg>',
    calendar: '<svg class="w-5 h-5 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>',
  };
  return icons[icon] || icons.user;
}

function startEditing() {
  isEditing = true;
  document.getElementById('edit-buttons-view').style.display = 'none';
  document.getElementById('edit-buttons-edit').style.display = 'flex';
  document.getElementById('alert-message').style.display = 'block';
  renderProfile();
}

function cancelEditing() {
  isEditing = false;
  document.getElementById('edit-buttons-view').style.display = 'block';
  document.getElementById('edit-buttons-edit').style.display = 'none';
  document.getElementById('alert-message').style.display = 'none';
  loadProfile(); // Reload original data
}

function saveProfile() {
  const btn = document.getElementById('save-btn');
  btn.disabled = true;
  btn.innerHTML = '<svg class="w-4 h-4 mr-2 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path></svg>Saving...';
  
  const formData = {};
  const fieldKeys = ['fullName', 'phone', 'university', 'major', 'graduationYear'];
  fieldKeys.forEach(key => {
    const input = document.getElementById(`field-${key}`);
    if (input) {
      formData[key] = input.value.trim() || null;
    }
  });
  
  // Save to backend via API
  if (window.saveProfileToBackend && auth.token) {
    window.saveProfileToBackend(formData).then(success => {
      if (success) {
        // Update local state after successful backend save
        if (auth.profile) {
          Object.assign(auth.profile, formData);
          localStorage.setItem('profile', JSON.stringify(auth.profile));
        }
        if (auth.user) {
          Object.assign(auth.user, formData);
          localStorage.setItem('user', JSON.stringify(auth.user));
        }
        originalData = { ...originalData, ...formData };
        isEditing = false;
        document.getElementById('edit-buttons-view').style.display = 'block';
        document.getElementById('edit-buttons-edit').style.display = 'none';
        document.getElementById('alert-message').style.display = 'none';
        document.getElementById('profile-name').textContent = formData.fullName || 'Student';
        renderProfile();
        toast.show('Profile updated successfully!', 'success');
      } else {
        toast.show('Failed to save to server. Please try again.', 'error');
      }
    }).catch(() => {
      toast.show('Network error. Please try again.', 'error');
    }).finally(() => {
      btn.disabled = false;
      btn.innerHTML = '<svg class="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path></svg>Save Changes';
    });
  } else {
    // Fallback: save to localStorage only
    if (auth.profile) {
      Object.assign(auth.profile, formData);
      localStorage.setItem('profile', JSON.stringify(auth.profile));
    }
    originalData = { ...originalData, ...formData };
    isEditing = false;
    document.getElementById('edit-buttons-view').style.display = 'block';
    document.getElementById('edit-buttons-edit').style.display = 'none';
    document.getElementById('alert-message').style.display = 'none';
    document.getElementById('profile-name').textContent = formData.fullName || 'Student';
    renderProfile();
    btn.disabled = false;
    btn.innerHTML = '<svg class="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path></svg>Save Changes';
    toast.show('Profile saved locally (server unavailable)', 'info');
  }
}

// Retake Quiz
async function retakeQuiz() {
  if (!confirm('Retaking the quiz will reset your current track recommendation. Continue?')) return;
  try {
    const res = await fetch(`${API_BASE_URL}/api/quiz/reset`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${auth.token}` }
    });
    if (res.ok) {
      // Clear local quiz state
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      user.quizCompleted = false;
      delete user.recommendedTrack;
      localStorage.setItem('user', JSON.stringify(user));
      const profile = JSON.parse(localStorage.getItem('profile') || '{}');
      profile.quizCompleted = false;
      delete profile.recommendedTrack;
      localStorage.setItem('profile', JSON.stringify(profile));
      toast.show('Quiz reset! Redirecting...', 'success');
      setTimeout(() => { window.location.href = 'quiz.html'; }, 1000);
    } else {
      const err = await res.json();
      toast.show(err.error || 'Failed to reset quiz', 'error');
    }
  } catch (e) {
    toast.show('Network error. Please try again.', 'error');
  }
}

// Initialize
document.addEventListener('DOMContentLoaded', () => {
  loadProfile();
});
