// Roadmaps JavaScript - Gallery & Dashboard Logic
// API_BASE_URL is defined in script.js which is loaded before this file
const ROADMAP_API_URL = window.API_BASE_URL || 'http://localhost:5000';

// DOM Elements
const views = {
  gallery: document.getElementById('tracks-view'),
  detail: document.getElementById('track-detail-view'),
  grid: document.getElementById('tracks-grid')
};

const detailElements = {
  title: document.getElementById('detail-title'),
  description: document.getElementById('detail-description'),
  duration: document.getElementById('detail-duration'),
  level: document.getElementById('detail-level'),
  salary: document.getElementById('detail-salary'),
  demand: document.getElementById('detail-demand'),
  skills: document.getElementById('detail-skills'),
  timeline: document.getElementById('courses-timeline')
};

// Modal Elements
const modal = {
  element: document.getElementById('lecture-modal'),
  breadcrumb: document.getElementById('modal-breadcrumb'),
  title: document.getElementById('modal-title'),
  body: document.getElementById('modal-body')
};

// State
let currentTrackId = null;

// Initialize
document.addEventListener('DOMContentLoaded', () => {
  const urlParams = new URLSearchParams(window.location.search);
  const trackId = urlParams.get('trackId');

  if (trackId) {
    loadTrackDashboard(trackId);
  } else {
    loadTracksGallery();
  }
});

// --- GALLERY VIEW ---

async function loadTracksGallery() {
  showView('gallery');
  views.grid.innerHTML = '<div class="col-span-full text-center py-12"><div class="animate-spin w-12 h-12 border-4 border-primary border-t-transparent rounded-full mx-auto"></div></div>';

  try {
    const response = await fetch(`${ROADMAP_API_URL}/api/tracks`);
    const data = await response.json();

    renderTracksGrid(data.tracks);
  } catch (error) {
    console.error('Failed to load tracks:', error);
    views.grid.innerHTML = '<div class="col-span-full text-center text-red-400">Failed to load tracks. Please try again later.</div>';
  }
}

function renderTracksGrid(tracks) {
  views.grid.innerHTML = tracks.map(track => `
    <div class="career-card-v2" onclick="window.location.href='?trackId=${track._id}'">
      <div class="career-icon-container">
        ${track.icon || '🚀'}
      </div>
      <h3 class="text-2xl font-display font-bold mb-3">${track.name}</h3>
      <p class="text-muted-foreground text-sm mb-6 flex-grow">
        ${track.description.substring(0, 120)}...
      </p>
      
      <div class="flex items-center gap-4 text-sm text-muted-foreground w-full justify-center border-t border-white/10 pt-4 mt-auto">
        <span class="flex items-center gap-1">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
            ${track.estimatedDuration}
        </span>
        <span class="flex items-center gap-1">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"></path></svg>
            ${track.difficulty}
        </span>
      </div>
    </div>
  `).join('');
}

// --- DASHBOARD VIEW ---

async function loadTrackDashboard(trackId) {
  showView('detail');
  currentTrackId = trackId;

  try {
    const response = await fetch(`${ROADMAP_API_URL}/api/tracks/${trackId}`);
    if (!response.ok) throw new Error('Track not found');

    const { track, courses } = await response.json();

    renderHero(track);
    renderSkills(track.skillsGained);
    renderTimeline(courses);

  } catch (error) {
    console.error('Failed to load dashboard:', error);
    if (window.toast) toast.show('Track not found. Showing all tracks.', 'error');
    // Only fall back to gallery if clearly a 404
    if (error.message === 'Track not found') {
      setTimeout(() => showTracksView(), 2000);
    } else {
      detailElements.title.textContent = 'Could not load track';
      detailElements.description.textContent = 'Please try refreshing the page.';
    }
  }
}

function renderHero(track) {
  detailElements.title.textContent = track.name;
  detailElements.description.textContent = track.description;
  detailElements.duration.innerHTML = `⏱️ ${track.estimatedDuration}`;
  detailElements.level.innerHTML = `📊 ${track.difficulty}`;
  detailElements.salary.textContent = track.averageSalary || 'Competitive';

  // Random demand logic for demo if missing
  detailElements.demand.textContent = track.demand || 'Very High';
}

function renderSkills(skills) {
  if (!skills || !skills.length) {
    detailElements.skills.innerHTML = '<span class="text-sm text-muted-foreground">No specific skills listed.</span>';
    return;
  }

  // Color palette for skill badges
  const colors = [
    { bg: 'rgba(6, 182, 212, 0.12)', border: 'rgba(6, 182, 212, 0.25)', text: '#22d3ee', icon: '🔷' },
    { bg: 'rgba(139, 92, 246, 0.12)', border: 'rgba(139, 92, 246, 0.25)', text: '#a78bfa', icon: '🟣' },
    { bg: 'rgba(16, 185, 129, 0.12)', border: 'rgba(16, 185, 129, 0.25)', text: '#34d399', icon: '🟢' },
    { bg: 'rgba(245, 158, 11, 0.12)', border: 'rgba(245, 158, 11, 0.25)', text: '#fbbf24', icon: '🟡' },
    { bg: 'rgba(244, 63, 94, 0.12)', border: 'rgba(244, 63, 94, 0.25)', text: '#f87171', icon: '🔴' },
  ];

  detailElements.skills.innerHTML = skills.map((skill, i) => {
    const c = colors[i % colors.length];
    return `
      <div class="skill-badge-enhanced" style="
        display: inline-flex;
        align-items: center;
        gap: 0.5rem;
        padding: 0.5rem 0.9rem;
        background: ${c.bg};
        border: 1px solid ${c.border};
        border-radius: 10px;
        color: ${c.text};
        font-size: 0.82rem;
        font-weight: 500;
        cursor: default;
        transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
        position: relative;
        overflow: hidden;
      "
      onmouseover="this.style.transform='translateY(-2px)'; this.style.boxShadow='0 4px 16px ${c.border}'"
      onmouseout="this.style.transform='translateY(0)'; this.style.boxShadow='none'"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="flex-shrink: 0;">
          <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
        </svg>
        <span>${skill}</span>
      </div>
    `;
  }).join('');
}

function renderTimeline(courses) {
  detailElements.timeline.innerHTML = courses.map((course, index) => `
    <div class="timeline-item">
        <div class="timeline-marker">
            <div class="timeline-dot"></div>
        </div>
        
        <div class="course-card">
            <!-- Header -->
            <div class="course-header" onclick="toggleCourse('${course._id}')">
                <div class="flex-1">
                    <div class="text-xs text-primary font-bold uppercase tracking-wider mb-1">Module ${index + 1}</div>
                    <h3 class="text-lg font-bold">${course.title}</h3>
                    <p class="text-sm text-muted-foreground mt-1">${course.description}</p>
                </div>
                <div class="text-muted-foreground">
                    <svg id="arrow-${course._id}" class="w-5 h-5 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"></path>
                    </svg>
                </div>
            </div>
            
            <!-- Content (Lectures) -->
            <div id="content-${course._id}" class="course-content">
                <div class="p-2" id="lectures-${course._id}">
                    <div class="text-center py-4 text-sm text-muted-foreground">Loading lectures...</div>
                </div>
            </div>
        </div>
    </div>
  `).join('');
}

// --- INTERACTION LOGIC ---

async function toggleCourse(courseId) {
  const content = document.getElementById(`content-${courseId}`);
  const arrow = document.getElementById(`arrow-${courseId}`);
  const lecturesContainer = document.getElementById(`lectures-${courseId}`);

  const isOpen = content.classList.contains('open');

  // Toggle UI
  if (isOpen) {
    content.classList.remove('open');
    arrow.style.transform = 'rotate(0deg)';
  } else {
    content.classList.add('open');
    arrow.style.transform = 'rotate(180deg)';

    // Load lectures if not already loaded
    if (!content.dataset.loaded) {
      await loadLectures(courseId, lecturesContainer);
      content.dataset.loaded = 'true';
    }
  }
}

async function loadLectures(courseId, container) {
  try {
    const response = await fetch(`${ROADMAP_API_URL}/api/tracks/courses/${courseId}/lectures`);
    const data = await response.json();

    if (!data.lectures || data.lectures.length === 0) {
      container.innerHTML = '<div class="text-center py-4 text-sm text-muted-foreground">No lectures found for this module.</div>';
      return;
    }

    container.innerHTML = data.lectures.map((lecture, i) => `
            <div class="lecture-row" onclick="openLecture('${lecture._id}')">
                <div class="play-icon">
                    <svg class="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z"></path>
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                    </svg>
                </div>
                <div>
                     <div class="text-xs text-muted-foreground mb-1">Lecture ${i + 1}</div>
                     <div class="font-medium text-foreground">${lecture.title}</div>
                </div>
                <div class="ml-auto text-xs text-muted-foreground bg-white/5 px-2 py-1 rounded">
                    ${lecture.duration}
                </div>
            </div>
        `).join('');

  } catch (error) {
    console.error('Failed to load lectures:', error);
    container.innerHTML = '<div class="text-center py-4 text-sm text-red-400">Failed to load lectures.</div>';
  }
}

// --- MODAL LOGIC ---

async function openLecture(lectureId) {
  modal.element.classList.add('active');
  document.body.style.overflow = 'hidden';

  // Reset Modal State
  modal.title.textContent = 'Loading...';
  modal.breadcrumb.textContent = 'Please wait...';
  modal.body.innerHTML = `
        <div class="flex flex-col items-center justify-center py-32">
            <div class="animate-spin w-16 h-16 border-4 border-primary border-t-transparent rounded-full mb-6"></div>
            <h3 class="text-xl font-bold animate-pulse">AI Instructor is Preparing your Lesson</h3>
        </div>
    `;

  try {
    const response = await fetch(`${ROADMAP_API_URL}/api/tracks/lectures/${lectureId}`);
    const data = await response.json();

    if (data.error) throw new Error(data.error);

    const { lecture } = data;

    // Update Metadata
    modal.title.textContent = lecture.title;
    modal.breadcrumb.textContent = `${lecture.course.title} • ${lecture.duration}`;

    // Render Content (Markdown)
    const htmlContent = parseMarkdown(lecture.content);
    modal.body.innerHTML = `<div class="prose prose-invert max-w-none">${htmlContent}</div>`;

  } catch (error) {
    modal.body.innerHTML = `
            <div class="text-center py-20">
                 <div class="text-red-500 text-5xl mb-4">⚠️</div>
                 <h3 class="text-xl font-bold">Failed to Generate Content</h3>
                 <p class="text-muted-foreground mt-2">${error.message}</p>
                 <button onclick="closeLectureModal()" class="btn btn-ghost mt-6">Close</button>
            </div>
        `;
  }
}

function closeLectureModal() {
  modal.element.classList.remove('active');
  document.body.style.overflow = '';
}

// --- HELPERS ---

function showView(viewName) {
  if (viewName === 'gallery') {
    views.gallery.classList.remove('hidden');
    views.detail.classList.add('hidden');
  } else {
    views.gallery.classList.add('hidden');
    views.detail.classList.remove('hidden');
  }
}

function showTracksView() {
  window.location.search = ''; // Reloads page without params, triggering gallery view
}

function parseMarkdown(text) {
  if (!text) return '';
  return text
    .replace(/^# (.*$)/gim, '<h1 class="text-3xl font-bold mb-6 text-primary border-b border-white/10 pb-4">$1</h1>')
    .replace(/^## (.*$)/gim, '<h2 class="text-2xl font-bold mb-4 mt-8 text-white">$1</h2>')
    .replace(/^### (.*$)/gim, '<h3 class="text-xl font-bold mb-3 mt-6 text-white">$1</h3>')
    .replace(/\*\*(.*)\*\*/gim, '<strong class="text-primary">$1</strong>')
    .replace(/```([\s\S]*?)```/gim, '<pre class="bg-[#0d1117] p-4 rounded-lg overflow-x-auto my-6 border border-white/10"><code>$1</code></pre>')
    .replace(/`([^`]+)`/gim, '<code class="bg-white/10 px-1.5 py-0.5 rounded text-sm font-mono text-primary">$1</code>')
    .replace(/^\- (.*$)/gim, '<li class="ml-4 list-disc text-muted-foreground mb-2">$1</li>')
    .replace(/\n/gim, '<br>');
}

// Expose functions to window (for inline HTML click handlers)
window.showTracksView = showTracksView;
window.toggleCourse = toggleCourse;
window.openLecture = openLecture;
window.closeLectureModal = closeLectureModal;

