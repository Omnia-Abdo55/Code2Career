# Interview Slash Commands Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add slash commands (/clarify, /hint, /skip, /examples, /help) to the interview simulation so users can get clarification and hints without exiting the interview flow.

**Architecture:** Backend adds a new `/api/interview/command` endpoint that processes slash commands and returns AI-generated responses without advancing the question. Hints and skips apply score penalties logged to the session. Frontend detects slash commands in the input and routes them separately.

**Tech Stack:** Node.js/Express backend, MongoDB/Mongoose, Vanilla JS frontend, OpenAI for AI responses.

---

## File Map

| File | Changes |
|------|---------|
| `backend/models/InterviewSession.js` | Add `commandLog` field to schema |
| `backend/routes/interview.routes.js` | Add `POST /command` route |
| `backend/controllers/interview.controller.js` | Add `handleCommand` function with AI prompts |
| `frontend/js/interview.js` | Add command detection in `sendMessage`, add `handleCommand` function |
| `frontend/pages/interview.html` | Add command hints bar below input |

---

## Task 1: Update InterviewSession Model

**Files:**
- Modify: `backend/models/InterviewSession.js:33-35`

- [ ] **Step 1: Add commandLog field to schema**

```javascript
const InterviewSessionSchema = new mongoose.Schema({
  // ... existing fields ...

  finalScore: Number,

  commandLog: [
    {
      command: String,    // 'hint' | 'skip'
      questionId: String,
      penalty: Number,
      timestamp: { type: Date, default: Date.now }
    }
  ]

}, { timestamps: true });
```

---

## Task 2: Add Route for Command Endpoint

**Files:**
- Modify: `backend/routes/interview.routes.js`

- [ ] **Step 1: Add command route**

```javascript
router.post('/command', authenticate, interviewController.handleCommand);
```

Insert after line 7 (after the `/answer` route).

---

## Task 3: Implement handleCommand in Controller

**Files:**
- Modify: `backend/controllers/interview.controller.js`

- [ ] **Step 1: Add handleCommand function after submitAnswer (after line 251)**

```javascript
// Handle slash commands
exports.handleCommand = async (req, res) => {
    try {
        const { sessionId, questionId, command } = req.body;

        if (!sessionId || !questionId || !command) {
            return res.status(400).json({
                message: 'sessionId, questionId, and command are required'
            });
        }

        const session = await InterviewSession.findById(sessionId);
        if (!session) {
            return res.status(404).json({ message: 'Session not found' });
        }

        // Find current question
        const questionInSession = session.questions.find(
            q => q.questionId === questionId
        );

        if (!questionInSession) {
            return res.status(404).json({ message: 'Question not found in session' });
        }

        const questionText = questionInSession.question;
        let response = '';
        let penalty = 0;

        switch (command.toLowerCase()) {
            case 'clarify':
                response = await generateCommandResponse(questionText, 'clarify');
                break;

            case 'hint':
                response = await generateCommandResponse(questionText, 'hint');
                penalty = -5;
                // Apply penalty to final score
                session.finalScore = Math.max(0, (session.finalScore || 100) + penalty);
                // Log command usage
                session.commandLog.push({
                    command: 'hint',
                    questionId,
                    penalty
                });
                await session.save();
                break;

            case 'skip':
                response = "Question skipped. Let's move to the next one.";
                penalty = -10;
                // Apply penalty to final score
                session.finalScore = Math.max(0, (session.finalScore || 100) + penalty);
                // Log command usage
                session.commandLog.push({
                    command: 'skip',
                    questionId,
                    penalty
                });
                await session.save();
                break;

            case 'examples':
                response = await generateCommandResponse(questionText, 'examples');
                break;

            case 'help':
                response = `Available commands:
💡 /clarify  — Rephrase the question differently
📝 /hint     — Get a subtle clue (-5 pts per use)
⏭️ /skip     — Skip to next question (-10 pts per use)
🌐 /examples — See a real-world example
❓ /help     — Show this list`;
                break;

            default:
                return res.status(400).json({ message: 'Unknown command' });
        }

        res.json({ response, command, penalty });

    } catch (error) {
        console.error('Handle command error:', error);
        res.status(500).json({ message: 'Failed to process command' });
    }
};
```

- [ ] **Step 2: Add generateCommandResponse helper function**

Add this function at the top of the file, after the existing helper variables (after line 82, before `// Start interview`):

```javascript
// Helper to generate AI responses for slash commands
async function generateCommandResponse(questionText, commandType) {
    let systemPrompt = '';

    switch (commandType) {
        case 'clarify':
            systemPrompt = `You are an AI Interview Coach. The candidate asked for clarification on this question:
"${questionText}"

Provide a rephrased version that gives no additional advantage. Do NOT:
- Give examples of what a good answer would contain
- Reveal the expected answer structure
- Simplify the question so it's easier

Do:
- Rephrase in different words
- Break down complex terms
- Clarify what is being asked for

Keep it brief (1-2 sentences).`;
            break;

        case 'hint':
            systemPrompt = `You are an AI Interview Coach. The candidate asked for a hint on this question:
"${questionText}"

Give a subtle clue that guides thinking without revealing the answer. Do NOT:
- State the answer directly
- Give the exact structure expected
- Make it trivially easy

Do:
- Point to a relevant concept
- Suggest an angle of approach
- Keep it genuinely cryptic

Keep it to 1-2 sentences.`;
            break;

        case 'examples':
            systemPrompt = `You are an AI Interview Coach. The candidate asked for a real-world example related to this question:
"${questionText}"

Provide ONE concrete, relatable example from industry or daily life that illustrates the concept without answering the question itself.

Do NOT:
- Use the example to reveal the answer
- Make it trivially map to the expected answer

Keep it brief (2-3 sentences).`;
            break;
    }

    try {
        const completion = await openai.chat.completions.create({
            model: 'gpt-4o',
            messages: [{ role: 'user', content: systemPrompt }],
            temperature: 0.7,
            max_tokens: 200
        });
        return completion.choices[0].message.content.trim();
    } catch (aiError) {
        console.error('AI command response error:', aiError.message);
        return 'Sorry, I couldn\'t generate a response. Please try again.';
    }
}
```

---

## Task 4: Update Frontend — Add Command Detection

**Files:**
- Modify: `frontend/js/interview.js`

- [ ] **Step 1: Add command hint bar to window object exports**

Add to the window exports at the bottom of the file (after line 531):
```javascript
window.handleCommand = handleCommand;
```

- [ ] **Step 2: Modify sendMessage to detect slash commands**

Replace the `sendMessage` function body (lines 171-257) with:

```javascript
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
    } else {
        // Existing answer submission flow
        submitAnswer(message);
    }
}
```

- [ ] **Step 3: Add submitAnswer function (extracted from existing logic)**

Add this function after `handleSlashCommand`:

```javascript
function submitAnswer(message) {
    addMessage(message, true);
    input.value = '';
    setInputState(true);
    showTypingIndicator();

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
            interviewActive = false;
            currentQuestionIndex = data.totalQuestions;
            updateProgress(data.totalQuestions, data.totalQuestions);

            addMessage("Thank you for completing the interview! I'm now compiling your evaluation report...", false);

            setTimeout(() => {
                fetchResults();
            }, 2000);
        } else {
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
```

- [ ] **Step 4: Add handleSlashCommand function**

Add this function before `submitAnswer`:

```javascript
function handleSlashCommand(message) {
    const input = document.getElementById('userInput');
    const cmd = message.slice(1).trim().toLowerCase();

    addMessage(message, true);
    input.value = '';
    setInputState(true);
    showTypingIndicator();

    const userAuth = getAuth();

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

        if (data.command === 'help' || data.command === 'skip') {
            // These don't need special handling, just show response
        }

        addMessage(data.response, false);

        if (data.penalty) {
            showToast(`Penalty applied: ${data.penalty} points`, 'warning');
        }

        setInputState(false);
        document.getElementById('userInput').focus();
    })
    .catch(error => {
        console.error('Handle command error:', error);
        hideTypingIndicator();
        setInputState(false);
        showToast('Failed to process command', 'error');
    });
}
```

---

## Task 5: Add Command Hints Bar to HTML

**Files:**
- Modify: `frontend/pages/interview.html`

- [ ] **Step 1: Add command hints bar below input section**

In `frontend/pages/interview.html`, find the input section (around line 162-170):

```html
<div class="input-section">
    <input type="text" id="userInput" placeholder="Type your answer..." onkeypress="handleKeyPress(event)">
    <button class="send-btn" onclick="sendMessage()">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <line x1="22" y1="2" x2="11" y2="13"></line>
            <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
        </svg>
    </button>
</div>
```

Add the hints bar after the closing `</div>` of input-section:

```html
<div class="input-section">
    <input type="text" id="userInput" placeholder="Type your answer..." onkeypress="handleKeyPress(event)">
    <button class="send-btn" onclick="sendMessage()">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <line x1="22" y1="2" x2="11" y2="13"></line>
            <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
        </svg>
    </button>
</div>
<div class="command-hints">
    <span>💡 /clarify</span>
    <span>📝 /hint (-5pts)</span>
    <span>⏭️ /skip (-10pts)</span>
    <span>🌐 /examples</span>
    <span>❓ /help</span>
</div>
```

- [ ] **Step 2: Add CSS for command hints**

Add to `frontend/css/interview.css` (check if file exists, if not use `frontend/css/interview-style.css` or similar):

```css
.command-hints {
    display: flex;
    flex-wrap: wrap;
    gap: 1rem;
    padding: 0.5rem 1rem;
    font-size: 0.75rem;
    color: hsl(var(--muted-foreground));
    background: transparent;
}

.command-hints span {
    cursor: pointer;
    opacity: 0.7;
    transition: opacity 0.2s;
}

.command-hints span:hover {
    opacity: 1;
}
```

---

## Verification

After implementation:

1. **Start an interview session**
2. **Type `/help`** — should display command list in chat
3. **Type `/clarify`** — should get rephrased question
4. **Type `/hint`** — should get subtle clue and show -5 penalty toast
5. **Type `/examples`** — should get real-world example
6. **Type `/skip`** — should skip question with -10 penalty toast
7. **Type normal answer** — should submit as answer (not command)
8. **Complete interview and check** — `commandLog` should appear in evaluation context

---

## Self-Review Checklist

- [ ] All 5 commands implemented (clarify, hint, skip, examples, help)
- [ ] Hint penalty: -5 applied and logged
- [ ] Skip penalty: -10 applied and logged
- [ ] Help returns formatted command list
- [ ] Commands do NOT advance question counter
- [ ] Commands do NOT mark questions as answered
- [ ] Normal answers still work as before
- [ ] Command hints bar visible in HTML
