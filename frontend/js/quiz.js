// Use API_BASE_URL from script.js via window.API_BASE_URL

let quiz = null; // Store quiz data
let currentQuestion = 0;
let answers = {};

async function startQuiz() {
  try {
    // Check if user already took the quiz
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    if (user.quizCompleted && user.recommendedTrack) {
      const trackId = typeof user.recommendedTrack === 'object' && user.recommendedTrack._id
        ? user.recommendedTrack._id
        : user.recommendedTrack;
      toast.show('You have already completed the quiz', 'info');
      setTimeout(() => {
        window.location.href = `roadmaps.html?trackId=${trackId}`;
      }, 1500);
      return;
    }

    // Fetch quiz from API
    const token = localStorage.getItem('token');
    if (!token) {
      toast.show('Please log in to take the quiz', 'error');
      window.location.href = '../login.html';
      return;
    }

    // Show loading state
    document.getElementById('start-screen').style.display = 'none';
    document.getElementById('quiz-screen').innerHTML = `
      <section class="pt-24 pb-12 min-h-[80vh] flex items-center">
        <div class="container px-4">
          <div class="text-center">
            <div class="animate-spin w-10 h-10 border-4 border-primary border-t-transparent rounded-full mx-auto mb-4"></div>
            <p class="text-muted-foreground">Generating your personalized quiz...</p>
          </div>
        </div>
      </section>
    `;
    document.getElementById('quiz-screen').style.display = 'block';

    const response = await fetch(`${API_BASE_URL}/api/quiz`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    if (!response.ok) {
      throw new Error('Failed to load quiz');
    }

    const data = await response.json();

    if (data.completed) {
      // Quiz already completed, show results
      showCompletedQuiz(data);
      return;
    }

    quiz = data;

    // Restore quiz screen HTML
    document.getElementById('quiz-screen').innerHTML = `
      <section class="pt-24 pb-12 min-h-[80vh] flex items-center">
        <div class="container px-4">
          <div class="max-w-2xl mx-auto">
            <!-- Progress -->
            <div class="mb-8">
              <div class="flex justify-between text-sm text-muted-foreground mb-2">
                <span id="question-number">Question 1 of 10</span>
                <span id="progress-percent">10% complete</span>
              </div>
              <div class="progress">
                <div class="progress-bar" id="progress-bar" style="width: 10%"></div>
              </div>
            </div>

            <!-- Question -->
            <div class="card card-glass animate-fade-in-up">
              <div class="p-6">
                <h2 class="text-2xl font-display font-bold mb-6" id="question-text"></h2>
                <div class="space-y-3" id="options-container"></div>
              </div>
            </div>

            <!-- Navigation -->
            <div class="flex justify-between mt-8">
              <button class="btn btn-ghost" onclick="previousQuestion()" id="prev-btn" disabled>
                <svg class="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 19l-7-7m0 0l7-7m-7 7h18"></path>
                </svg>
                Previous
              </button>
              
              <button class="btn btn-hero" onclick="submitQuiz()" id="submit-btn" style="display: none;">
                See Results
                <svg class="w-4 h-4 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 7l5 5m0 0l-5 5m5-5H6"></path>
                </svg>
              </button>
            </div>
          </div>
        </div>
      </section>
    `;

    showQuestion();
  } catch (error) {
    console.error('Error loading quiz:', error);

    // Improved error message
    let message = 'Failed to load quiz. Please try again.';
    if (error.message.includes('Quiz not found')) {
      message = 'We could not generate a quiz for you. Please contact support.';
    } else if (error.name === 'TypeError' && error.message === 'Failed to fetch') {
      message = 'Cannot connect to server. Please check if the backend is running.';
    } else if (!navigator.onLine) {
      message = 'You are offline. Please check your internet connection.';
    }

    toast.show(message, 'error');
    document.getElementById('quiz-screen').style.display = 'none';
    document.getElementById('start-screen').style.display = 'block';
  }
}

function showQuestion() {
  if (!quiz || !quiz.questions) return;

  const question = quiz.questions[currentQuestion];
  document.getElementById('question-text').textContent = question.question;
  document.getElementById('question-number').textContent = `Question ${currentQuestion + 1} of ${quiz.questions.length}`;

  const progress = ((currentQuestion + 1) / quiz.questions.length) * 100;
  document.getElementById('progress-percent').textContent = `${Math.round(progress)}% complete`;
  document.getElementById('progress-bar').style.width = `${progress}%`;

  const container = document.getElementById('options-container');
  container.innerHTML = question.options.map((option, index) => `
    <button class="quiz-option ${answers[currentQuestion] === index ? 'selected' : ''}" 
            onclick="selectAnswer(${index})">
      <span class="font-medium">${option}</span>
    </button>
  `).join('');

  // Update navigation buttons
  document.getElementById('prev-btn').disabled = currentQuestion === 0;
  document.getElementById('submit-btn').style.display =
    (currentQuestion === quiz.questions.length - 1 && answers[currentQuestion] !== undefined) ? 'block' : 'none';
}

function selectAnswer(optionIndex) {
  answers[currentQuestion] = optionIndex;
  showQuestion();

  // Auto-advance after short delay
  if (currentQuestion < quiz.questions.length - 1) {
    setTimeout(() => {
      if (answers[currentQuestion] === optionIndex) {
        nextQuestion();
      }
    }, 300);
  }
}

function nextQuestion() {
  if (currentQuestion < quiz.questions.length - 1) {
    currentQuestion++;
    showQuestion();
  }
}

function previousQuestion() {
  if (currentQuestion > 0) {
    currentQuestion--;
    showQuestion();
  }
}

async function submitQuiz() {
  try {
    // Check all questions are answered
    const allAnswered = Object.keys(answers).length === quiz.questions.length;
    if (!allAnswered) {
      toast.show('Please answer all questions before submitting', 'error');
      return;
    }

    // Convert answers object to array
    const answersArray = Object.keys(answers).sort((a, b) => parseInt(a) - parseInt(b)).map(key => answers[key]);

    const token = localStorage.getItem('token');

    // Show AI Processing Loading Screen
    document.getElementById('quiz-screen').innerHTML = `
      <section class="pt-24 pb-12 min-h-[80vh] flex items-center">
        <div class="container px-4">
          <div class="text-center max-w-2xl mx-auto">
            <!-- FIXED CONTAINER WITH PIXEL SIZING -->
            <div class="relative mx-auto mb-6" style="width: 64px; height: 64px;">
              <div class="absolute inset-0 border-2 border-primary/20 rounded-full animate-ping" style="width: 64px; height: 64px;"></div>
              <div class="absolute inset-0 border-2 border-primary border-t-transparent rounded-full animate-spin" style="width: 64px; height: 64px;"></div>
              <div class="absolute inset-0 flex items-center justify-center">
                <!-- SIMPLIFIED ICON WITH FIXED SIZE -->
                <svg class="text-primary" style="width: 32px; height: 32px;" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M12 6v6m0 0v6m0-6h6m-6 0H6"></path>
                </svg>
              </div>
            </div>
            
            <h2 class="text-2xl font-display font-bold mb-2">AI is Analyzing Your Profile</h2>
            <p class="text-muted-foreground mb-6 max-w-md mx-auto">
              Matching your skills, interests, and personality with optimal career paths...
            </p>
            
            <div class="space-y-3 max-w-md mx-auto">
              <div class="flex items-start gap-3 text-sm text-muted-foreground">
                <div class="mt-1 w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
                <span>Analyzing response patterns</span>
              </div>
              <div class="flex items-start gap-3 text-sm text-muted-foreground">
                <div class="mt-1 w-2 h-2 rounded-full bg-blue-500 animate-pulse delay-100"></div>
                <span>Identifying core strengths</span>
              </div>
              <div class="flex items-start gap-3 text-sm text-muted-foreground">
                <div class="mt-1 w-2 h-2 rounded-full bg-purple-500 animate-pulse delay-200"></div>
                <span>Generating personalized roadmap</span>
              </div>
            </div>
          </div>
        </div>
      </section>
`;

    const response = await fetch(`${API_BASE_URL}/api/quiz/submit`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ answers: answersArray })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to submit quiz');
    }

    const data = await response.json();

    const trackId = data.result.recommendedTrack?._id || data.result.recommendedTrack;

    // Update user data in localStorage
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    user.quizCompleted = true;
    user.recommendedTrack = trackId;
    localStorage.setItem('user', JSON.stringify(user));

    // Also update profile in localStorage
    const profile = JSON.parse(localStorage.getItem('profile') || '{}');
    profile.quizCompleted = true;
    profile.recommendedTrack = trackId;
    localStorage.setItem('profile', JSON.stringify(profile));

    // Store trackId for later redirect
    window._pendingTrackId = trackId;

    // Show results on the page instead of immediately redirecting
    showResults(data.result);

  } catch (error) {
    console.error('Error submitting quiz:', error);
    toast.show(error.message || 'Failed to submit quiz', 'error');
    document.getElementById('quiz-screen').style.display = 'none';
    document.getElementById('start-screen').style.display = 'block';
  }
}

function showResults(result) {
  document.getElementById('quiz-screen').style.display = 'none';

  const resultsScreen = document.getElementById('results-screen');
  resultsScreen.style.display = 'block';

  // Calculate match percentage (using the highest score among all tracks)
  const scores = result.scores;
  const scoreValues = Object.values(scores);
  const maxScore = Math.max(...scoreValues);

  document.getElementById('match-percent').textContent = `${maxScore}%`;
  document.getElementById('career-title').textContent = result.recommendedTrack.name;
  document.getElementById('career-description').textContent = result.reasoning;

  const skillsList = document.getElementById('skills-list');
  skillsList.innerHTML = result.recommendedTrack.skillsGained.slice(0, 6).map(skill => `
    <span class="px-3 py-1 rounded-full bg-primary/10 text-primary text-sm">${skill}</span>
  `).join('');

  // Show feedback modal
  showFeedbackModal();
}

function showCompletedQuiz(data) {
  // Quiz already completed, redirect to roadmap with track
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const trackId = typeof data.recommendedTrack === 'object' && data.recommendedTrack._id
    ? data.recommendedTrack._id
    : data.recommendedTrack || user.recommendedTrack;

  if (trackId) {
    const resolvedId = typeof trackId === 'object' && trackId._id ? trackId._id : trackId;
    toast.show('You have already completed the quiz', 'info');
    setTimeout(() => {
      window.location.href = `roadmaps.html?trackId=${resolvedId}`;
    }, 1500);
    return;
  }

  // Fallback: show results inline
  document.getElementById('quiz-screen').style.display = 'none';
  const resultsScreen = document.getElementById('results-screen');
  resultsScreen.style.display = 'block';

  toast.show('You have already completed the quiz', 'info');

  const token = localStorage.getItem('token');
  fetch(`${API_BASE_URL}/api/quiz/result`, {
    headers: {
      'Authorization': `Bearer ${token}`
    }
  })
    .then(res => res.json())
    .then(resData => showResults(resData))
    .catch(err => {
      console.error('Error loading results:', err);
      toast.show('Failed to load quiz results', 'error');
    });
}

async function retakeQuiz() {
  const token = localStorage.getItem('token');
  if (!token) { toast.show('Please sign in first', 'error'); return; }
  if (!confirm('Retaking the quiz will reset your current track recommendation. Continue?')) return;
  try {
    const res = await fetch(`${API_BASE_URL}/api/quiz/reset`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (res.ok) {
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      user.quizCompleted = false;
      delete user.recommendedTrack;
      localStorage.setItem('user', JSON.stringify(user));
      const profile = JSON.parse(localStorage.getItem('profile') || '{}');
      profile.quizCompleted = false;
      delete profile.recommendedTrack;
      localStorage.setItem('profile', JSON.stringify(profile));
      toast.show('Quiz reset! Restarting...', 'success');
      setTimeout(() => { window.location.href = 'quiz.html'; }, 1000);
    } else {
      const err = await res.json();
      toast.show(err.error || 'Failed to reset quiz', 'error');
    }
  } catch (e) {
    toast.show('Network error. Please try again.', 'error');
  }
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

// ── Feedback Modal ──
let _feedbackQr = 0;
let _feedbackTa = 0;

function showFeedbackModal() {
  // Check if user already submitted feedback
  const token = localStorage.getItem('token');
  if (!token) return;

  fetch(`${API_BASE_URL}/api/feedback`, {
    headers: { 'Authorization': `Bearer ${token}` }
  })
    .then(r => r.json())
    .then(data => {
      if (data.submitted) {
        toast.show('You already submitted feedback', 'info');
        return;
      }
      showModal();
    })
    .catch(() => {
      showModal();
    });

  function showModal() {
    document.getElementById('feedback-modal').classList.remove('hidden');
    document.getElementById('feedback-modal').classList.add('flex');
  }
}

function renderStarRating(containerId, callback) {
  const container = document.getElementById(containerId);
  if (!container) return;
  container.innerHTML = '';
  let current = 0;
  for (let i = 1; i <= 5; i++) {
    const star = document.createElement('button');
    star.type = 'button';
    star.className = 'star-btn';
    star.innerHTML = `<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`;
    star.dataset.value = i;
    star.addEventListener('click', () => {
      current = i;
      container.querySelectorAll('.star-btn').forEach((s, idx) => {
        s.classList.toggle('active', idx < current);
      });
      callback(current);
    });
    star.addEventListener('mouseenter', () => {
      container.querySelectorAll('.star-btn').forEach((s, idx) => {
        s.classList.toggle('hover', idx < i);
      });
    });
    star.addEventListener('mouseleave', () => {
      container.querySelectorAll('.star-btn').forEach((s, idx) => {
        s.classList.remove('hover');
      });
    });
    container.appendChild(star);
  }
}

function onQrSelected(val) {
  _feedbackQr = val;
}

function onTaSelected(val) {
  _feedbackTa = val;
}

async function submitFeedback() {
  if (_feedbackQr === 0 || _feedbackTa === 0) {
    toast.show('Please rate both questions before submitting', 'error');
    return;
  }

  const token = localStorage.getItem('token');
  const comment = document.getElementById('feedback-comment').value.trim();

  try {
    const response = await fetch(`${API_BASE_URL}/api/feedback`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        questionRelevance: _feedbackQr,
        trackAccuracy: _feedbackTa,
        comment
      })
    });

    if (!response.ok) {
      const err = await response.json();
      throw new Error(err.error || 'Failed to submit feedback');
    }

    toast.show('Thank you for your feedback!', 'success');
    document.getElementById('feedback-modal').classList.add('hidden');
    document.getElementById('feedback-modal').classList.remove('flex');
  } catch (error) {
    toast.show(error.message || 'Failed to submit feedback', 'error');
  }
}

function skipFeedback() {
  document.getElementById('feedback-modal').classList.add('hidden');
  document.getElementById('feedback-modal').classList.remove('flex');
}

function redirectToRoadmap() {
  const trackId = window._pendingTrackId;
  if (trackId) {
    window.location.href = `roadmaps.html?trackId=${trackId}`;
  } else {
    window.location.href = 'roadmaps.html';
  }
}

// Init star ratings when modal is shown
document.addEventListener('DOMContentLoaded', () => {
  renderStarRating('qr-stars', onQrSelected);
  renderStarRating('ta-stars', onTaSelected);
});

// Export functions globally for onclick handlers
window.startQuiz = startQuiz;
window.showQuestion = showQuestion;
window.selectAnswer = selectAnswer;
window.nextQuestion = nextQuestion;
window.previousQuestion = previousQuestion;
window.submitQuiz = submitQuiz;
window.retakeQuiz = retakeQuiz;
window.submitFeedback = submitFeedback;
window.skipFeedback = skipFeedback;
