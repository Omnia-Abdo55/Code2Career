// CV & Portfolio Builder JavaScript - Connected to Backend API
// Use window.API_BASE_URL from script.js via window.API_BASE_URL

// State
let cvData = {
    fullName: '',
    email: '',
    phone: '',
    location: '',
    summary: '',
    skills: [],
    experiences: [],
    education: []
};

let portfolioData = {
    projects: [],
    currentProject: {
        id: '',
        title: '',
        description: '',
        imageUrl: '',
        liveUrl: '',
        githubUrl: '',
        technologies: []
    },
    isEditing: false
};

let selectedTemplate = 'modern';

// Remove conflicting auth variable - use window.auth from script.js instead

// Debounced preview update
let previewTimeout;
function debouncedUpdatePreview() {
    clearTimeout(previewTimeout);
    previewTimeout = setTimeout(updateCVPreview, 150);
}

// Utility Functions
function showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    if (toast) {
        toast.textContent = message;
        toast.className = `toast ${type} show`;

        setTimeout(() => {
            toast.classList.remove('show');
        }, 3000);
    } else {
        // Fallback alert if no toast element
        alert(message);
    }
}

function generateId() {
    return Date.now().toString() + Math.random().toString(36).substring(2, 11);
}

// API Functions
async function loadCVFromBackend() {
    const userAuth = window.auth;
    if (!userAuth || !userAuth.token) {
        console.log('No auth, using local state');
        return;
    }

    try {
        const response = await fetch(`${window.API_BASE_URL}/api/cv`, {
            headers: {
                'Authorization': `Bearer ${userAuth.token}`
            }
        });

        if (response.ok) {
            const data = await response.json();
            if (data.cv && data.cv.fullName !== undefined) {
                // Populate form with existing CV data
                cvData.fullName = data.cv.fullName || '';
                cvData.email = data.cv.email || '';
                cvData.phone = data.cv.phone || '';
                cvData.location = data.cv.location || '';
                cvData.summary = data.cv.summary || '';
                cvData.skills = data.cv.skills || [];
                cvData.experiences = data.cv.experiences || [];
                cvData.education = data.cv.education || [];
                selectedTemplate = data.cv.template || 'modern';

                // Sync projects into portfolioData
                portfolioData.projects = (data.cv.projects || []).map(p => ({
                    id: p._id || p.id || generateId(),
                    title: p.title || '',
                    description: p.description || '',
                    imageUrl: p.imageUrl || '',
                    liveUrl: p.liveUrl || '',
                    githubUrl: p.githubUrl || '',
                    technologies: p.technologies || []
                }));

                // Update form fields
                document.getElementById('fullName').value = cvData.fullName;
                document.getElementById('email').value = cvData.email;
                document.getElementById('phone').value = cvData.phone;
                document.getElementById('location').value = cvData.location;
                document.getElementById('summary').value = cvData.summary;
                document.getElementById('skills').value = cvData.skills.join(', ');

                // Render existing data
                renderExperiences();
                renderEducation();
                renderProjects();

                // Update preview
                updateCVPreview();
            }
        }
    } catch (error) {
        console.log('Could not load CV from backend:', error);
    }
}

async function saveCVToBackend() {
    const userAuth = window.auth;
    if (!userAuth || !userAuth.token) {
        showToast('Please sign in to save your CV', 'error');
        return false;
    }

    try {
        const response = await fetch(`${window.API_BASE_URL}/api/cv`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${userAuth.token}`
            },
            body: JSON.stringify({
                fullName: cvData.fullName,
                email: cvData.email,
                phone: cvData.phone,
                location: cvData.location,
                summary: cvData.summary,
                skills: cvData.skills,
                experiences: cvData.experiences,
                education: cvData.education,
                projects: portfolioData.projects,
                template: selectedTemplate
            })
        });

        if (response.ok) {
            showToast('CV saved successfully!', 'success');
            return true;
        } else {
            showToast('Failed to save CV', 'error');
            return false;
        }
    } catch (error) {
        console.error('Save CV error:', error);
        showToast('Error saving CV. Please try again.', 'error');
        return false;
    }
}

async function addProjectToBackend(project) {
    const userAuth = window.auth;
    if (!userAuth || !userAuth.token) return false;

    try {
        const response = await fetch(`${window.API_BASE_URL}/api/cv/projects`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${userAuth.token}`
            },
            body: JSON.stringify(project)
        });

        if (response.ok) {
            const data = await response.json();
            return data.projects;
        }
    } catch (error) {
        console.log('Could not add project to backend:', error);
    }
    return false;
}

async function deleteProjectFromBackend(projectId) {
    const userAuth = window.auth;
    if (!userAuth || !userAuth.token) return false;

    try {
        const response = await fetch(`${window.API_BASE_URL}/api/cv/projects/${projectId}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${userAuth.token}`
            }
        });

        if (response.ok) {
            const data = await response.json();
            return data.projects;
        }
    } catch (error) {
        console.log('Could not delete project from backend:', error);
    }
    return false;
}

async function updateProjectOnBackend(projectId, project) {
    const userAuth = window.auth;
    if (!userAuth || !userAuth.token) return false;

    try {
        const response = await fetch(`${window.API_BASE_URL}/api/cv/projects/${projectId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${userAuth.token}`
            },
            body: JSON.stringify(project)
        });

        if (response.ok) {
            const data = await response.json();
            return data.projects;
        }
    } catch (error) {
        console.log('Could not update project on backend:', error);
    }
    return false;
}

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    initTabs();
    initTemplates();
    initCVForm();
    initPortfolio();
    addEducation(); // Add initial education entry

    // Load existing CV data from backend
    loadCVFromBackend();

    // Init WorkHub toggle
    initWorkHubToggle();
});

function initWorkHubToggle() {
    const toggleBtn = document.getElementById('workhubToggleBtn');
    const statusSpan = document.getElementById('workhubStatus');
    if (!toggleBtn) return;

    // Load current WorkHub status
    const user = window.auth?.user;
    const profile = window.auth?.profile;
    const isOnWorkHub = profile?.isOnWorkHub || user?.isOnWorkHub || false;
    updateWorkHubUI(isOnWorkHub, statusSpan, toggleBtn);

    toggleBtn.addEventListener('click', async () => {
        toggleBtn.disabled = true;
        toggleBtn.style.opacity = '0.6';
        try {
            const result = await window.toggleWorkHub();
            if (result) {
                updateWorkHubUI(result.isOnWorkHub, statusSpan, toggleBtn);
                showToast(result.isOnWorkHub ? 'Profile published to Work Hub!' : 'Profile hidden from Work Hub', 'success');
                // Update local state
                if (window.auth.profile) {
                    window.auth.profile.isOnWorkHub = result.isOnWorkHub;
                    localStorage.setItem('profile', JSON.stringify(window.auth.profile));
                }
            } else {
                showToast('Failed to update Work Hub status', 'error');
            }
        } catch (e) {
            showToast('Network error. Please try again.', 'error');
        } finally {
            toggleBtn.disabled = false;
            toggleBtn.style.opacity = '1';
        }
    });
}

function updateWorkHubUI(isOnWorkHub, statusSpan, btn) {
    if (isOnWorkHub) {
        statusSpan.textContent = 'Published on Work Hub ✓';
        btn.style.borderColor = '#22c55e';
        btn.style.color = '#22c55e';
    } else {
        statusSpan.textContent = 'Publish to Work Hub';
        btn.style.borderColor = 'hsl(var(--primary)/0.3)';
        btn.style.color = 'hsl(var(--primary))';
    }
}

// Tab Management
function initTabs() {
    // Main tabs (CV/Portfolio)
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const tab = btn.dataset.tab;

            document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            document.querySelectorAll('.tab-content').forEach(content => {
                content.classList.remove('active');
            });
            document.getElementById(`${tab}-section`).classList.add('active');
        });
    });

    // Layout toggle (Side-by-side / Editor only)
    document.querySelectorAll('.toggle-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const layout = btn.dataset.view;

            document.querySelectorAll('.toggle-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            const splitLayout = document.querySelector('.cv-split-layout');
            const editView = document.getElementById('edit-view');
            const previewView = document.getElementById('preview-view');

            if (layout === 'edit') {
                splitLayout.style.gridTemplateColumns = '1fr';
                editView.style.display = 'block';
                previewView.style.display = 'none';
            } else if (layout === 'preview') {
                splitLayout.style.gridTemplateColumns = '1fr';
                editView.style.display = 'none';
                previewView.style.display = 'block';
                updateCVPreview();
            } else { // side-by-side
                splitLayout.style.gridTemplateColumns = '1fr 1fr';
                editView.style.display = 'block';
                previewView.style.display = 'block';
                updateCVPreview();
            }
        });
    });
}

// Template Selection
function initTemplates() {
    document.querySelectorAll('.template-card').forEach(card => {
        card.addEventListener('click', () => {
            document.querySelectorAll('.template-card').forEach(c => c.classList.remove('active'));
            card.classList.add('active');
            selectedTemplate = card.dataset.template;
            updateCVPreview();
        });
    });
}

// CV Form
function initCVForm() {
    // Input listeners
    const fields = ['fullName', 'email', 'phone', 'location', 'summary'];
    fields.forEach(id => {
        const el = document.getElementById(id);
        if (el) {
            el.addEventListener('input', (e) => {
                cvData[id] = e.target.value;
                debouncedUpdatePreview();
            });
        }
    });

    // Skills field - parse comma-separated
    const skillsEl = document.getElementById('skills');
    if (skillsEl) {
        skillsEl.addEventListener('input', (e) => {
            cvData.skills = e.target.value.split(',').map(s => s.trim()).filter(s => s);
            debouncedUpdatePreview();
        });
    }

    // Buttons
    const addExpBtn = document.getElementById('addExperience');
    if (addExpBtn) addExpBtn.addEventListener('click', addExperience);

    const addEduBtn = document.getElementById('addEducation');
    if (addEduBtn) addEduBtn.addEventListener('click', addEducation);

    // Save CV button
    const saveBtn = document.getElementById('saveCVBtn');
    if (saveBtn) {
        saveBtn.addEventListener('click', async () => {
            saveBtn.disabled = true;
            saveBtn.textContent = 'Saving...';
            await saveCVToBackend();
            saveBtn.disabled = false;
            saveBtn.textContent = 'Save CV';
        });
    }

    // Download PDF
    const downloadBtn = document.querySelector('.download-btn');
    if (downloadBtn) {
        downloadBtn.addEventListener('click', downloadCVAsPDF);
    }
}

// Experience Management
function addExperience() {
    const exp = {
        id: generateId(),
        company: '',
        position: '',
        duration: '',
        description: ''
    };

    cvData.experiences.push(exp);
    renderExperiences();
    debouncedUpdatePreview();
}

function removeExperience(id) {
    cvData.experiences = cvData.experiences.filter(e => e.id !== id);
    renderExperiences();
    debouncedUpdatePreview();
}

function updateExperience(id, field, value) {
    const exp = cvData.experiences.find(e => e.id === id);
    if (exp) exp[field] = value;
    debouncedUpdatePreview();
}

// Convert * followed by space to bullet point in textarea
function convertBulletPoints(textarea) {
    const value = textarea.value;
    // Replace *  (asterisk + space) with • (bullet)
    if (value.includes('* ')) {
        textarea.value = value.replace(/\* /g, '• ');
    }
}

function renderExperiences() {
    const container = document.getElementById('experienceList');

    if (!container) return;

    if (cvData.experiences.length === 0) {
        container.innerHTML = `
            <div class="mission-empty-state">
                <div class="mission-console">
                    <div class="console-ring"></div>
                    <div class="console-ring"></div>
                    <div class="console-center">
                        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"></path>
                        </svg>
                    </div>
                </div>
                <h4>No Missions Logged</h4>
                <p>Add your first work experience to begin your journey</p>
            </div>
        `;
        return;
    }

    container.innerHTML = cvData.experiences.map((exp, index) => `
        <div class="command-module" data-id="${exp.id}">
            <div class="module-header">
                <div class="module-id">
                    <div class="module-badge">${index + 1}</div>
                    <span class="module-title-display">${exp.company || 'New Experience'}</span>
                </div>
                <button class="mission-delete-btn" onclick="removeExperience('${exp.id}')" title="Remove Mission">
                    <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
                    </svg>
                </button>
            </div>
            <div class="module-body">
                <div class="instrument-row">
                    <div class="instrument">
                        <label class="instrument-label">
                            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4"></path>
                            </svg>
                            Company
                        </label>
                        <input type="text" class="instrument-input" placeholder="Acme Corp"
                               value="${exp.company}"
                               oninput="updateExperience('${exp.id}', 'company', this.value)">
                    </div>
                    <div class="instrument">
                        <label class="instrument-label">
                            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4"></path>
                            </svg>
                            Position
                        </label>
                        <input type="text" class="instrument-input" placeholder="Software Engineer"
                               value="${exp.position}"
                                oninput="updateExperience('${exp.id}', 'position', this.value)">
                    </div>
                </div>
                <div class="instrument-row">
                    <div class="instrument">
                        <label class="instrument-label">
                            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path>
                            </svg>
                            Duration
                        </label>
                        <input type="text" class="instrument-input duration-input" placeholder="Jan 2023 - Present"
                               value="${exp.duration}"
                               oninput="updateExperience('${exp.id}', 'duration', this.value)">
                    </div>
                </div>
                <div class="instrument">
                    <label class="instrument-label">
                        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
                        </svg>
                        Mission Brief & Achievements
                    </label>
                    <textarea class="instrument-textarea" placeholder="Describe your key contributions and achievements... Use * followed by space for bullet points"
                              oninput="updateExperience('${exp.id}', 'description', this.value); convertBulletPoints(this)">${exp.description}</textarea>
                    <div class="bullet-hint">
                        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                        </svg>
                        Type * followed by space for bullet points
                    </div>
                </div>
            </div>
        </div>
    `).join('');
}

// Education Management
function addEducation() {
    const edu = {
        id: generateId(),
        school: '',
        degree: '',
        year: ''
    };

    cvData.education.push(edu);
    renderEducation();
    debouncedUpdatePreview();
}

function removeEducation(id) {
    if (cvData.education.length > 1) {
        cvData.education = cvData.education.filter(e => e.id !== id);
        renderEducation();
        debouncedUpdatePreview();
    }
}

function updateEducation(id, field, value) {
    const edu = cvData.education.find(e => e.id === id);
    if (edu) edu[field] = value;
    debouncedUpdatePreview();
}

function renderEducation() {
    const container = document.getElementById('educationList');

    if (!container) return;

    if (cvData.education.length === 0) {
        container.innerHTML = `
            <div class="mission-empty-state">
                <div class="mission-console">
                    <div class="console-ring"></div>
                    <div class="console-ring"></div>
                    <div class="console-center">
                        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 14l9-5-9-5-9 5 9 5z"></path>
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z"></path>
                        </svg>
                    </div>
                </div>
                <h4>No Education Records</h4>
                <p>Add your academic background to build your profile</p>
            </div>
        `;
        return;
    }

    container.innerHTML = cvData.education.map((edu, index) => `
        <div class="command-module" data-id="${edu.id}">
            <div class="module-header">
                <div class="module-id">
                    <div class="module-badge">${index + 1}</div>
                    <input type="text" class="module-title-input" placeholder="Institution / University"
                           value="${edu.school}" data-field="school"
                            oninput="updateEducation('${edu.id}', 'school', this.value)">
                </div>
                ${cvData.education.length > 1 ? `
                    <button class="mission-delete-btn" onclick="removeEducation('${edu.id}')" title="Remove Record">
                        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
                        </svg>
                    </button>
                ` : ''}
            </div>
            <div class="module-body">
                <div class="instrument-row">
                    <div class="instrument">
                        <label class="instrument-label">
                            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4"></path>
                            </svg>
                            Degree / Program
                        </label>
                        <input type="text" class="instrument-input" placeholder="Bachelor of Science in Computer Science"
                               value="${edu.degree}"
                               oninput="updateEducation('${edu.id}', 'degree', this.value)">
                    </div>
                    <div class="instrument">
                        <label class="instrument-label">
                            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path>
                            </svg>
                            Graduation Year
                        </label>
                        <input type="text" class="instrument-input duration-input" placeholder="2024"
                               value="${edu.year}"
                               oninput="updateEducation('${edu.id}', 'year', this.value)">
                    </div>
                </div>
            </div>
        </div>
    `).join('');
}

// CV Preview
function updateCVPreview() {
    const preview = document.getElementById('cvPreview');

    if (!preview) return;

    // tag preview with currently selected template so CSS can style layouts differently
    preview.dataset.template = selectedTemplate;

    let html = `
        <div class="cv-header">
            <h1>${cvData.fullName || 'Your Name'}</h1>
            <div class="cv-contact">
                ${cvData.email ? `<span>${cvData.email}</span>` : '<span>email@example.com</span>'}
                ${cvData.phone ? `<span>${cvData.phone}</span>` : '<span>+1 234 567890</span>'}
                ${cvData.location ? `<span>${cvData.location}</span>` : ''}
            </div>
        </div>
    `;

    // Summary
    if (cvData.summary) {
        html += `
            <div class="cv-section">
                <h2>Professional Summary</h2>
                <p>${cvData.summary}</p>
            </div>
        `;
    }

    // Skills
    if (cvData.skills && cvData.skills.length > 0) {
        html += `
            <div class="cv-section">
                <h2>Skills</h2>
                <div class="skills-tags">
                    ${cvData.skills.map(skill => `<span class="skill-badge">${skill}</span>`).join('')}
                </div>
            </div>
        `;
    }

    // Experience
    if (cvData.experiences && cvData.experiences.length > 0) {
        html += `
            <div class="cv-section">
                <h2>Experience</h2>
                ${cvData.experiences.map(exp => `
                    <div class="cv-exp-item">
                        <div class="cv-item-header">
                            <div>
                                <h3>${exp.position || 'Position'}</h3>
                                <div class="company">${exp.company || 'Company Name'}</div>
                            </div>
                            <div class="duration">${exp.duration || ''}</div>
                        </div>
                        ${exp.description ? `<p>${exp.description}</p>` : ''}
                    </div>
                `).join('')}
            </div>
        `;
    }

    // Education
    if (cvData.education && cvData.education.length > 0) {
        html += `
            <div class="cv-section">
                <h2>Education</h2>
                ${cvData.education.map(edu => `
                    <div class="cv-edu-item">
                        <div class="cv-item-header">
                            <div>
                                <h3>${edu.degree || 'Degree'}</h3>
                                <div class="company">${edu.school || 'School Name'}</div>
                            </div>
                            <div class="duration">${edu.year || ''}</div>
                        </div>
                    </div>
                `).join('')}
            </div>
        `;
    }

    // Portfolio Projects
    if (portfolioData.projects && portfolioData.projects.length > 0) {
        html += `
            <div class="cv-section">
                <h2>Portfolio Projects</h2>
                ${portfolioData.projects.filter(p => p.title).map(project => `
                    <div class="cv-project-item">
                        <h3>${project.title}</h3>
                        ${project.technologies && project.technologies.length > 0 ?
                            `<div class="skills-tags">${project.technologies.map(t => `<span class="skill-badge">${t}</span>`).join('')}</div>` : ''
                        }
                        ${project.description ? `<p>${project.description}</p>` : ''}
                        ${project.liveUrl || project.githubUrl ? `
                            <div class="project-links">
                                ${project.liveUrl ? `<a href="${project.liveUrl}" target="_blank">Live Demo</a>` : ''}
                                ${project.githubUrl ? `<a href="${project.githubUrl}" target="_blank">GitHub</a>` : ''}
                            </div>
                        ` : ''}
                    </div>
                `).join('')}
            </div>
        `;
    }

    preview.innerHTML = html;
}

// Portfolio Management
function initPortfolio() {
    const addTechBtn = document.getElementById('addTech');
    if (addTechBtn) addTechBtn.addEventListener('click', addTechnology);

    const techInput = document.getElementById('techInput');
    if (techInput) {
        techInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                addTechnology();
            }
        });
    }

    const saveProjectBtn = document.getElementById('saveProject');
    if (saveProjectBtn) saveProjectBtn.addEventListener('click', saveProject);

    const cancelProjectBtn = document.getElementById('cancelProject');
    if (cancelProjectBtn) cancelProjectBtn.addEventListener('click', cancelProject);
}

function addTechnology() {
    const input = document.getElementById('techInput');
    const tech = input.value.trim();

    if (tech && !portfolioData.currentProject.technologies.includes(tech)) {
        portfolioData.currentProject.technologies.push(tech);
        input.value = '';
        renderTechnologies();
    }
}

function removeTechnology(tech) {
    portfolioData.currentProject.technologies =
        portfolioData.currentProject.technologies.filter(t => t !== tech);
    renderTechnologies();
}

function renderTechnologies() {
    const container = document.getElementById('techTags');

    if (!container) return;

    if (portfolioData.currentProject.technologies.length === 0) {
        container.innerHTML = '';
        return;
    }

    container.innerHTML = portfolioData.currentProject.technologies.map(tech => `
        <span class="tech-tag">
            ${tech}
            <button onclick="removeTechnology('${tech}')" style="display: inline-flex; align-items: center; justify-content: center;">
                <svg width="12" height="12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
                </svg>
            </button>
        </span>
    `).join('');
}

async function saveProject() {
    const title = document.getElementById('projectTitle').value.trim();

    if (!title) {
        showToast('Project title is required', 'error');
        return;
    }

    portfolioData.currentProject.title = title;
    portfolioData.currentProject.description = document.getElementById('projectDesc').value;
    portfolioData.currentProject.imageUrl = document.getElementById('projectImage').value;
    portfolioData.currentProject.liveUrl = document.getElementById('projectLive').value;
    portfolioData.currentProject.githubUrl = document.getElementById('projectGithub').value;

    if (portfolioData.isEditing) {
        // Update existing project locally and on backend
        const index = portfolioData.projects.findIndex(p => p.id === portfolioData.currentProject.id);
        if (index !== -1) {
            portfolioData.projects[index] = { ...portfolioData.currentProject };
            const backendResult = await updateProjectOnBackend(portfolioData.currentProject.id, portfolioData.currentProject);
            if (backendResult) {
                showToast('Project updated');
            } else {
                showToast('Project updated locally, but sync failed', 'error');
            }
        }
    } else {
        // Add new project
        portfolioData.currentProject.id = generateId();
        portfolioData.projects.push({ ...portfolioData.currentProject });

        // Also save to backend and sync IDs
        const backendProjects = await addProjectToBackend(portfolioData.currentProject);
        if (backendProjects) {
            // Sync local projects with backend IDs
            portfolioData.projects = backendProjects.map(p => ({
                id: p._id || p.id || generateId(),
                title: p.title || '',
                description: p.description || '',
                imageUrl: p.imageUrl || '',
                liveUrl: p.liveUrl || '',
                githubUrl: p.githubUrl || '',
                technologies: p.technologies || []
            }));
        }
    }

    resetProjectForm();
    renderProjects();

    // Update CV preview with new projects
    updateCVPreview();
}

function editProject(id) {
    const project = portfolioData.projects.find(p => p.id === id);
    if (!project) return;

    portfolioData.currentProject = { ...project };
    portfolioData.isEditing = true;

    document.getElementById('projectTitle').value = project.title;
    document.getElementById('projectDesc').value = project.description;
    document.getElementById('projectImage').value = project.imageUrl;
    document.getElementById('projectLive').value = project.liveUrl;
    document.getElementById('projectGithub').value = project.githubUrl;

    document.getElementById('projectFormTitle').textContent = 'Edit Project';
    document.getElementById('saveProjectText').textContent = 'Update Project';
    document.getElementById('cancelProject').style.display = 'inline-block';

    renderTechnologies();
}

async function deleteProject(id) {
    portfolioData.projects = portfolioData.projects.filter(p => p.id !== id);

    // Also delete from backend
    await deleteProjectFromBackend(id);

    showToast('Project deleted');
    renderProjects();

    // Update CV preview
    updateCVPreview();
}

function cancelProject() {
    resetProjectForm();
}

function resetProjectForm() {
    portfolioData.currentProject = {
        id: '',
        title: '',
        description: '',
        imageUrl: '',
        liveUrl: '',
        githubUrl: '',
        technologies: []
    };
    portfolioData.isEditing = false;

    document.getElementById('projectTitle').value = '';
    document.getElementById('projectDesc').value = '';
    document.getElementById('projectImage').value = '';
    document.getElementById('projectLive').value = '';
    document.getElementById('projectGithub').value = '';

    document.getElementById('projectFormTitle').textContent = 'Add New Project';
    document.getElementById('saveProjectText').textContent = 'Add Project';
    document.getElementById('cancelProject').style.display = 'none';

    renderTechnologies();
}

function renderProjects() {
    const container = document.getElementById('projectsList');
    const count = document.getElementById('projectCount');

    if (!container) return;

    if (count) count.textContent = portfolioData.projects.length;

    if (portfolioData.projects.length === 0) {
        container.innerHTML = `
            <div class="empty-message">
                <svg class="w-16 h-16 mb-4 opacity-30" fill="none" stroke="currentColor" viewBox="0 0 24 24" style="margin: 0 auto 1rem; display: block;">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z"></path>
                </svg>
                <p>No projects yet. Add your first project!</p>
            </div>
        `;
        return;
    }

    container.innerHTML = portfolioData.projects.map(project => `
        <div class="project-item">
            <div class="project-content">
                ${project.imageUrl ?
                    `<img src="${project.imageUrl}" alt="${project.title}" class="project-img">` :
                    `<div class="project-img-placeholder">
                        <svg class="w-8 h-8 opacity-30" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path>
                        </svg>
                    </div>`
                }
                <div class="project-info">
                    <h4>${project.title}</h4>
                    <div class="project-links">
                        ${project.liveUrl ?
                            `<a href="${project.liveUrl}" target="_blank">
                                <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"></path></svg>
                                Live Demo
                            </a>` : ''
                        }
                        ${project.githubUrl ?
                            `<a href="${project.githubUrl}" target="_blank">
                                <svg class="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24"><path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/></svg>
                                GitHub
                            </a>` : ''
                        }
                    </div>
                </div>
            </div>
            <div class="project-actions">
                <button class="btn-edit" onclick="editProject('${project.id}')">Edit</button>
                <button class="btn-delete" onclick="deleteProject('${project.id}')">Delete</button>
            </div>
        </div>
    `).join('');
}

// Highlight current navbar link
document.addEventListener('DOMContentLoaded', () => {
    const navbarLinks = document.querySelectorAll('.navbar-link');
    const currentPath = window.location.pathname.split("/").pop();

    navbarLinks.forEach(link => {
        const linkPath = link.getAttribute('href').split("/").pop();
        if (linkPath === currentPath) {
            link.classList.add('active');
        }
    });
});

// Template configs for PDF
const PDF_TEMPLATE_STYLES = {
    modern: {
        accent: [34, 211, 238],
        headerAlign: 'center',
        font: 'helvetica',
        sectionStyle: 'line'
    },
    classic: {
        accent: [0, 0, 0],
        headerAlign: 'center',
        font: 'times',
        sectionStyle: 'double'
    },
    minimal: {
        accent: [100, 100, 100],
        headerAlign: 'left',
        font: 'helvetica',
        sectionStyle: 'none'
    }
};

// Download CV as PDF
function downloadCVAsPDF() {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
    });

    const tmpl = PDF_TEMPLATE_STYLES[selectedTemplate] || PDF_TEMPLATE_STYLES.modern;
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 20;
    const contentWidth = pageWidth - (margin * 2);
    let y = margin;

    // Header - Name
    doc.setFontSize(tmpl.font === 'times' ? 22 : 24);
    doc.setFont(tmpl.font, 'bold');
    doc.setTextColor(...tmpl.accent);
    const name = cvData.fullName || 'Your Name';
    doc.text(name, tmpl.headerAlign === 'center' ? pageWidth / 2 : margin, y, { align: tmpl.headerAlign === 'center' ? 'center' : 'left' });
    y += 12;

    // Contact info
    doc.setFontSize(10);
    doc.setFont(tmpl.font, 'normal');
    doc.setTextColor(100, 100, 100);
    const contactInfo = [];
    if (cvData.email) contactInfo.push(cvData.email);
    if (cvData.phone) contactInfo.push(cvData.phone);
    if (cvData.location) contactInfo.push(cvData.location);
    if (contactInfo.length > 0) {
        doc.text(contactInfo.join(' | '), tmpl.headerAlign === 'center' ? pageWidth / 2 : margin, y, { align: tmpl.headerAlign === 'center' ? 'center' : 'left' });
        y += 10;
    }

    // Divider line
    y += 2;
    if (tmpl.sectionStyle === 'line') {
        doc.setDrawColor(...tmpl.accent);
        doc.setLineWidth(0.5);
        doc.line(margin, y, pageWidth - margin, y);
    } else if (tmpl.sectionStyle === 'double') {
        doc.setDrawColor(180, 180, 180);
        doc.setLineWidth(0.3);
        doc.line(margin, y, pageWidth - margin, y);
        y += 1;
        doc.line(margin, y, pageWidth - margin, y);
    }
    y += 10;

    // Reset text color for content
    doc.setTextColor(0, 0, 0);

    // Professional Summary
    if (cvData.summary) {
        doc.setFontSize(14);
        doc.setFont(tmpl.font, 'bold');
        doc.setTextColor(...tmpl.accent);
        doc.text('Professional Summary', margin, y);
        y += 7;

        doc.setFontSize(10);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(60, 60, 60);
        const summaryLines = doc.splitTextToSize(cvData.summary, contentWidth);
        summaryLines.forEach(line => {
            if (y > pageHeight - 15) {
                doc.addPage();
                y = margin;
            }
            doc.text(line, margin, y);
            y += 5;
        });
        y += 5;
    }

    // Skills
    if (cvData.skills && cvData.skills.length > 0) {
        doc.setFontSize(14);
        doc.setFont(tmpl.font, 'bold');
        doc.setTextColor(...tmpl.accent);
        doc.text('Skills', margin, y);
        y += 7;

        doc.setFontSize(10);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(60, 60, 60);
        const skillsText = cvData.skills.join(', ');
        const skillsLines = doc.splitTextToSize(skillsText, contentWidth);
        skillsLines.forEach(line => {
            if (y > pageHeight - 15) {
                doc.addPage();
                y = margin;
            }
            doc.text(line, margin, y);
            y += 5;
        });
        y += 5;
    }

    // Experience
    if (cvData.experiences && cvData.experiences.length > 0) {
        doc.setFontSize(14);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(34, 211, 238);
        doc.text('Experience', margin, y);
        y += 7;

        cvData.experiences.forEach(exp => {
            if (y > pageHeight - 30) {
                doc.addPage();
                y = margin;
            }

            // Company and Position
            doc.setFontSize(11);
            doc.setFont('helvetica', 'bold');
            doc.setTextColor(0, 0, 0);
            const posText = exp.position || 'Position';
            const comText = exp.company ? ` - ${exp.company}` : '';
            doc.text(posText + comText, margin, y);
            y += 5;

            // Duration
            if (exp.duration) {
                doc.setFontSize(9);
                doc.setFont('helvetica', 'italic');
                doc.setTextColor(100, 100, 100);
                doc.text(exp.duration, margin, y);
                y += 5;
            }

            // Description
            if (exp.description) {
                doc.setFontSize(10);
                doc.setFont('helvetica', 'normal');
                doc.setTextColor(60, 60, 60);
                const descLines = doc.splitTextToSize(exp.description, contentWidth);
                descLines.forEach(line => {
                    if (y > pageHeight - 15) {
                        doc.addPage();
                        y = margin;
                    }
                    doc.text(line, margin, y);
                    y += 4;
                });
            }
            y += 3;
        });
    }

    // Education
    if (cvData.education && cvData.education.length > 0) {
        if (y > pageHeight - 40) {
            doc.addPage();
            y = margin;
        }

        doc.setFontSize(14);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(34, 211, 238);
        doc.text('Education', margin, y);
        y += 7;

        cvData.education.forEach(edu => {
            if (y > pageHeight - 20) {
                doc.addPage();
                y = margin;
            }

            doc.setFontSize(11);
            doc.setFont('helvetica', 'bold');
            doc.setTextColor(0, 0, 0);
            doc.text(edu.degree || 'Degree', margin, y);
            y += 5;

            doc.setFontSize(10);
            doc.setFont('helvetica', 'normal');
            doc.setTextColor(60, 60, 60);
            let eduLine = edu.school || 'School';
            if (edu.year) eduLine += ` (${edu.year})`;
            doc.text(eduLine, margin, y);
            y += 6;
        });
    }

    // Portfolio Projects
    if (portfolioData.projects && portfolioData.projects.length > 0) {
        if (y > pageHeight - 40) {
            doc.addPage();
            y = margin;
        }

        doc.setFontSize(14);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(34, 211, 238);
        doc.text('Portfolio Projects', margin, y);
        y += 7;

        portfolioData.projects.forEach(project => {
            if (y > pageHeight - 30) {
                doc.addPage();
                y = margin;
            }

            doc.setFontSize(11);
            doc.setFont(tmpl.font, 'bold');
            doc.setTextColor(0, 0, 0);
            doc.text(project.title || 'Project', margin, y);
            y += 5;

            if (project.technologies && project.technologies.length > 0) {
                doc.setFontSize(9);
                doc.setFont(tmpl.font, 'italic');
                doc.setTextColor(100, 100, 100);
                doc.text(project.technologies.join(', '), margin, y);
                y += 4;
            }

            if (project.description) {
                doc.setFontSize(10);
                doc.setFont(tmpl.font, 'normal');
                doc.setTextColor(60, 60, 60);
                const projLines = doc.splitTextToSize(project.description, contentWidth);
                projLines.forEach(line => {
                    if (y > pageHeight - 15) {
                        doc.addPage();
                        y = margin;
                    }
                    doc.text(line, margin, y);
                    y += 4;
                });
            }
            y += 3;
        });
    }

    // Download the PDF
    const fileName = `${(cvData.fullName || 'CV').replace(/\s+/g, '_')}_CV.pdf`;
    doc.save(fileName);
    showToast('CV downloaded successfully!', 'success');
}

// Export functions globally for onclick handlers and use window.AUTH from script.js
window.API_BASE_URL = window.API_BASE_URL || 'http://localhost:5000';