// Interview Simulation JavaScript - Connected to Backend API
// Use API_BASE_URL from script.js via window.API_BASE_URL

let currentQuestionIndex = 0;
let sessionId = null;
let currentQuestion = null;
let totalQuestions = 0;
let interviewActive = false;
let conversationHistory = [];
let track = null;

function getAuth() {
    const storedToken = localStorage.getItem('token');
    const storedUser = localStorage.getItem('user');
    if (storedToken && storedUser) {
        return {
            token: storedToken,
            user: JSON.parse(storedUser)
        };
    }
    return null;
}

function getCurrentTime() {
    const now = new Date();
    return now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
}

function startInterview() {
    const userAuth = getAuth();
    if (!userAuth || !userAuth.token) {
        showToast('Please sign in to start the interview', 'error');
        return;
    }

    document.getElementById('startScreen').style.display = 'none';
    document.getElementById('loadingScreen').style.display = 'flex';
    document.getElementById('loadingText').textContent = 'Preparing your interview environment...';

    currentQuestionIndex = 0;
    interviewActive = true;
    conversationHistory = [];

    // Get user's track from localStorage or default
    const storedProfile = localStorage.getItem('profile');
    let userTrack = 'Software Engineering'; // default

    if (storedProfile) {
        const profile = JSON.parse(storedProfile);
        if (profile.recommendedTrack) {
            if (typeof profile.recommendedTrack === 'object' && profile.recommendedTrack.name) {
                userTrack = profile.recommendedTrack.name;
            } else if (typeof profile.recommendedTrack === 'string' && !profile.recommendedTrack.startsWith('mock-') && !profile.recommendedTrack.match(/^[0-9a-f]{24}$/i)) {
                // Only use the string if it looks like a real track name, not an ObjectId or mock
                userTrack = profile.recommendedTrack;
            }
        }
    }

    track = userTrack;

    // Call backend to start interview
    fetch(`${API_BASE_URL}/api/interview/start`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${userAuth.token}`
        },
        body: JSON.stringify({
            track: track,
            difficulty: 'medium'
        })
    })
    .then(response => {
        if (!response.ok) {
            return response.json().then(err => {
                throw new Error(err.message || 'Failed to start interview');
            });
        }
        document.getElementById('loadingText').textContent = 'Generating personalized questions for ' + track + '...';
        return response.json();
    })
    .then(data => {
        document.getElementById('loadingText').textContent = 'Finalizing your interview session...';
        sessionId = data.sessionId;
        totalQuestions = data.totalQuestions;
        currentQuestionIndex = 0;

        document.getElementById('loadingScreen').style.display = 'none';
        document.getElementById('chatScreen').style.display = 'grid';

        // Show intro message with track info
        addMessage(
            `Hello! I'm your AI Interview Coach for ${track}. ` +
            `This interview will assess your technical knowledge and behavioral skills. ` +
            `You will answer ${totalQuestions} questions total (5 technical + 10 behavioral). ` +
            `Let's begin with the first technical question.\n\n` +
            data.question.question,
            false
        );

        currentQuestion = data.question;
        updateProgress(1, totalQuestions);
        setInputState(false);

        setTimeout(() => {
            document.getElementById('userInput').focus();
        }, 100);
    })
    .catch(error => {
        console.error('Start interview error:', error);
        document.getElementById('loadingScreen').style.display = 'none';
        document.getElementById('startScreen').style.display = 'flex';
        showToast(error.message || 'Failed to start interview. Please try again.', 'error');
    });
}

function goBack() {
    if (interviewActive) {
        if (confirm('Are you sure you want to end the interview? Your progress will be lost.')) {
            interviewActive = false;
            window.location.href = 'student-home.html';
        }
    } else {
        window.location.href = 'student-home.html';
    }
}

function addMessage(content, isUser = false) {
    const chatMessages = document.getElementById('chatMessages');
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${isUser ? 'user-message' : 'ai-message'}`;

    const displayContent = content.replace(/\n/g, '<br>');

    messageDiv.innerHTML = `
        <div class="message-header">
            <span class="message-author">${isUser ? 'You' : 'AI Coach'}</span>
            <span class="message-time">${getCurrentTime()}</span>
        </div>
        <div class="message-content">
            <p>${displayContent}</p>
        </div>
    `;

    chatMessages.appendChild(messageDiv);
    chatMessages.scrollTop = chatMessages.scrollHeight;

    conversationHistory.push({ content, isUser, timestamp: new Date() });
}

function showTypingIndicator() {
    document.getElementById('typingIndicator').style.display = 'flex';
    const chatMessages = document.getElementById('chatMessages');
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

function hideTypingIndicator() {
    document.getElementById('typingIndicator').style.display = 'none';
}

function setInputState(disabled) {
    const input = document.getElementById('userInput');
    const sendBtn = document.querySelector('.send-btn');
    input.disabled = disabled;
    sendBtn.disabled = disabled;
    sendBtn.style.opacity = disabled ? '0.5' : '1';
}

function updateProgress(current, total) {
    const percentage = (current / total) * 100;
    document.getElementById('progressBar').style.width = percentage + '%';
    document.getElementById('progressText').textContent = `${current}/${total}`;
}

function sendMessage() {
    const input = document.getElementById('userInput');
    const message = input.value.trim();

    if (!message || !interviewActive) return;

    const userAuth = getAuth();
    if (!userAuth || !userAuth.token) {
        showToast('Please sign in to continue', 'error');
        return;
    }

    if (!sessionId || !currentQuestion) {
        showToast('Interview session error. Please restart.', 'error');
        return;
    }

    if (message.startsWith('/')) {
        // Route to command handler
        handleSlashCommand(message);
        return; // Prevent any further processing
    }

    // Regular answer submission
    submitAnswer(message);
}

function handleSlashCommand(message) {
    const input = document.getElementById('userInput');
    const userAuth = getAuth();
    if (!userAuth || !userAuth.token) {
        showToast('Please sign in to continue', 'error');
        return;
    }

    if (!sessionId || !currentQuestion) {
        showToast('Interview session error. Please restart.', 'error');
        return;
    }

    // Parse command from message (remove leading '/', trim, lowercase)
    const cmd = message.slice(1).trim().toLowerCase();

    addMessage(message, true);
    input.value = '';
    setInputState(true);
    showTypingIndicator();

    fetch(`${API_BASE_URL}/api/interview/command`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${userAuth.token}`
        },
        body: JSON.stringify({
            sessionId: sessionId,
            questionId: currentQuestion.questionId,
            command: cmd
        })
    })
    .then(response => {
        if (!response.ok) {
            throw new Error('Failed to process command');
        }
        return response.json();
    })
    .then(data => {
        hideTypingIndicator();
        addMessage(data.response, false);

        if (data.penalty) {
            showToast(`Command penalty: ${data.penalty}`, 'error');
        }

        setInputState(false);
        input.focus();
    })
    .catch(error => {
        console.error('Command error:', error);
        hideTypingIndicator();
        setInputState(false);
        showToast('Failed to process command. Please try again.', 'error');
        input.focus();
    });
}

function submitAnswer(message) {
    // Guard: reject any slash commands that somehow got here
    if (message.startsWith('/')) {
        showToast('Unknown command. Type /help for available commands.', 'error');
        return;
    }

    const input = document.getElementById('userInput');
    const userAuth = getAuth();
    if (!userAuth || !userAuth.token) {
        showToast('Please sign in to continue', 'error');
        return;
    }

    if (!sessionId || !currentQuestion) {
        showToast('Interview session error. Please restart.', 'error');
        return;
    }

    addMessage(message, true);
    input.value = '';
    setInputState(true);
    showTypingIndicator();

    // Send answer to backend
    fetch(`${API_BASE_URL}/api/interview/answer`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${userAuth.token}`
        },
        body: JSON.stringify({
            sessionId: sessionId,
            questionId: currentQuestion.questionId,
            answer: message
        })
    })
    .then(response => {
        if (!response.ok) {
            throw new Error('Failed to submit answer');
        }
        return response.json();
    })
    .then(data => {
        hideTypingIndicator();

        if (data.isComplete) {
            // Interview complete
            interviewActive = false;
            currentQuestionIndex = data.totalQuestions;
            updateProgress(data.totalQuestions, data.totalQuestions);

            addMessage("Thank you for completing the interview! I'm now compiling your evaluation report...", false);

            setTimeout(() => {
                fetchResults();
            }, 2000);
        } else {
            // More questions to answer
            currentQuestionIndex = data.currentQuestion;
            currentQuestion = data.question;

            updateProgress(data.currentQuestion, data.totalQuestions);

            showTypingIndicator();

            setTimeout(() => {
                hideTypingIndicator();

                const questionTypeLabel = data.questionType === 'technical' ?
                    'technical question' : 'behavioral question';
                addMessage(
                    `(${questionTypeLabel} ${data.currentQuestion}/${data.totalQuestions})\n\n` +
                    data.question.question,
                    false
                );

                setInputState(false);
                document.getElementById('userInput').focus();
            }, 1500);
        }
    })
    .catch(error => {
        console.error('Submit answer error:', error);
        hideTypingIndicator();
        setInputState(false);
        showToast('Failed to submit answer. Please try again.', 'error');
    });
}

function fetchResults() {
    document.getElementById('chatScreen').style.display = 'none';
    document.getElementById('loadingScreen').style.display = 'flex';
    document.getElementById('loadingText').textContent = 'Collecting your interview answers...';

    const userAuth = getAuth();

    fetch(`${API_BASE_URL}/api/interview/result/${sessionId}`, {
        method: 'GET',
        headers: {
            'Authorization': `Bearer ${userAuth.token}`
        }
    })
    .then(response => {
        if (!response.ok) {
            throw new Error('Failed to get results');
        }
        document.getElementById('loadingText').textContent = 'Evaluating technical skills...';
        return response.json();
    })
    .then(data => {
        document.getElementById('loadingText').textContent = 'Generating personalized feedback...';
        showEvaluationScreen(data.evaluation);
    })
    .catch(error => {
        console.error('Fetch results error:', error);
        document.getElementById('loadingScreen').style.display = 'none';
        showToast('Failed to fetch results. Please try again.', 'error');
        document.getElementById('startScreen').style.display = 'flex';
    });
}

function handleKeyPress(event) {
    if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault();
        sendMessage();
    }
}

function endInterview() {
    if (interviewActive && sessionId) {
        interviewActive = false;
        setInputState(true);

        // Try to get partial results
        fetchResults();
    }
}

function exitInterview() {
    document.getElementById('chatScreen').style.display = 'none';
    document.getElementById('evaluationScreen').style.display = 'none';
    document.getElementById('startScreen').style.display = 'flex';

    currentQuestionIndex = 0;
    sessionId = null;
    currentQuestion = null;
    interviewActive = false;
    conversationHistory = [];
    updateProgress(0, totalQuestions || 15);
}

function exitToHome() {
    interviewActive = false;
    currentQuestionIndex = 0;
    sessionId = null;
    currentQuestion = null;
    conversationHistory = [];
    window.location.href = 'student-home.html';
}

// ---- EVALUATION ----

function showEvaluationScreen(evaluation) {
    document.getElementById('loadingScreen').style.display = 'none';
    document.getElementById('evaluationScreen').style.display = 'block';

    // Animate the overall score
    animateScore(evaluation.overallScore);

    // Update skill bars
    setTimeout(() => {
        animateSkillBars(
            evaluation.technicalScore,
            evaluation.communicationScore,
            evaluation.problemSolvingScore,
            evaluation.confidenceScore
        );
    }, 500);

    // Update text content
    document.getElementById('techScore').textContent = evaluation.technicalScore + '%';
    document.getElementById('commScore').textContent = evaluation.communicationScore + '%';
    document.getElementById('problemScore').textContent = evaluation.problemSolvingScore + '%';
    document.getElementById('confScore').textContent = evaluation.confidenceScore + '%';

    window.scrollTo(0, 0);
}

function animateSkillBars(tech, comm, problem, conf) {
    const techFill = document.querySelector('.tech-fill');
    const commFill = document.querySelector('.communication-fill');
    const problemFill = document.querySelector('.problem-fill');
    const confFill = document.querySelector('.confidence-fill');

    if (techFill) techFill.style.width = tech + '%';
    if (commFill) commFill.style.width = comm + '%';
    if (problemFill) problemFill.style.width = problem + '%';
    if (confFill) confFill.style.width = conf + '%';
}

function animateScore(targetScore) {
    const scoreElement = document.getElementById('overallScore');
    const scoreCircle = document.getElementById('scoreCircle');
    const circumference = 2 * Math.PI * 70;

    scoreCircle.style.strokeDasharray = circumference;
    scoreCircle.style.strokeDashoffset = circumference;

    let currentScore = 0;
    const duration = 2000;
    const stepTime = 20;
    const steps = duration / stepTime;
    const increment = targetScore / steps;

    const interval = setInterval(() => {
        currentScore += increment;
        if (currentScore >= targetScore) {
            currentScore = targetScore;
            clearInterval(interval);
        }
        scoreElement.textContent = Math.round(currentScore);
        const offset = circumference - (currentScore / 100) * circumference;
        scoreCircle.style.strokeDashoffset = offset;
    }, stepTime);
}

function startNewInterview() {
    document.getElementById('evaluationScreen').style.display = 'none';
    document.getElementById('startScreen').style.display = 'flex';

    // Reset skill bars
    document.querySelector('.tech-fill').style.width = '0%';
    document.querySelector('.communication-fill').style.width = '0%';
    document.querySelector('.problem-fill').style.width = '0%';
    document.querySelector('.confidence-fill').style.width = '0%';

    currentQuestionIndex = 0;
    sessionId = null;
    currentQuestion = null;
    interviewActive = false;
    conversationHistory = [];
    updateProgress(0, 15);
    window.scrollTo(0, 0);
}

function downloadReport() {
    const userAuth = getAuth();
    const downloadBtn = document.querySelector('.btn-secondary-eval');

    // Disable button and show loading state
    if (downloadBtn) {
        downloadBtn.disabled = true;
        downloadBtn.innerHTML = `
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="animate-spin"><path d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path></svg>
            Preparing report...`;
    }

    showToast('Preparing your report...', 'info');

    // Fetch latest evaluation before downloading
    fetch(`${API_BASE_URL}/api/interview/result/${sessionId}`, {
        method: 'GET',
        headers: {
            'Authorization': `Bearer ${userAuth.token}`
        }
    })
    .then(response => response.json())
    .then(data => {
        const evaluation = data.evaluation;
        const reportContent = `
INTERVIEW EVALUATION REPORT
Generated: ${new Date().toLocaleString()}
Track: ${track}
Session ID: ${sessionId}

========================================
OVERALL SCORE: ${evaluation.overallScore}/100
========================================

SKILL BREAKDOWN:
----------------
Technical Knowledge: ${evaluation.technicalScore}%
Communication: ${evaluation.communicationScore}%
Problem Solving: ${evaluation.problemSolvingScore}%
Confidence: ${evaluation.confidenceScore}%

TECHNICAL STRENGTHS:
-------------------
${evaluation.technicalStrengths?.map(s => `✓ ${s}`).join('\n') || 'N/A'}

TECHNICAL IMPROVEMENTS:
-----------------------
${evaluation.technicalImprovements?.map(s => `→ ${s}`).join('\n') || 'N/A'}

BEHAVIORAL STRENGTHS:
---------------------
${evaluation.behavioralStrengths?.map(s => `✓ ${s}`).join('\n') || 'N/A'}

BEHAVIORAL IMPROVEMENTS:
------------------------
${evaluation.behavioralImprovements?.map(s => `→ ${s}`).join('\n') || 'N/A'}

OVERALL RECOMMENDATION:
-----------------------
${evaluation.recommendation}

========================================
End of Report
        `;

        const blob = new Blob([reportContent], { type: 'text/plain' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `interview-report-${Date.now()}.txt`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);

        showToast('Report downloaded successfully!', 'success');
    })
    .catch(error => {
        console.error('Download report error:', error);
        showToast('Failed to generate report', 'error');
    })
    .finally(() => {
        // Reset button state
        if (downloadBtn) {
            downloadBtn.disabled = false;
            downloadBtn.innerHTML = `
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path></svg>
                Download Report`;
        }
    });
}

// Toast notification helper
function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.textContent = message;
    toast.style.cssText = `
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

    if (type === 'success') {
        toast.style.background = 'hsl(142, 76%, 36%)';
        toast.style.color = 'white';
    } else if (type === 'error') {
        toast.style.background = 'hsl(0, 84%, 60%)';
        toast.style.color = 'white';
    }

    document.body.appendChild(toast);

    setTimeout(() => {
        toast.style.animation = 'fade-in-up 0.3s ease-out reverse';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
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

// Command help popup
function toggleHelpPopup() {
    const popup = document.getElementById('commandHelpPopup');
    if (popup) {
        popup.style.display = popup.style.display === 'block' ? 'none' : 'block';
    }
}

// Close help popup on outside click
document.addEventListener('click', function(e) {
    const popup = document.getElementById('commandHelpPopup');
    if (popup && !e.target.closest('.command-hints')) {
        popup.style.display = 'none';
    }
});

// Export functions globally for onclick handlers
window.startInterview = startInterview;
window.goBack = goBack;
window.sendMessage = sendMessage;
window.handleKeyPress = handleKeyPress;
window.endInterview = endInterview;
window.exitInterview = exitInterview;
window.exitToHome = exitToHome;
window.startNewInterview = startNewInterview;
window.downloadReport = downloadReport;
window.showToast = showToast;
window.handleSlashCommand = handleSlashCommand;
window.submitAnswer = submitAnswer;
