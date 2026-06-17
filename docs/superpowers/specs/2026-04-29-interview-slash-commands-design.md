# Interview Simulation — Slash Commands Design

## Overview

Add slash commands to the interview chat so users can ask for clarification, hints, and examples without exiting the interview flow. Commands are processed server-side and do not advance the question counter.

---

## Slash Commands

| Command | Description | Score Impact |
|---------|-------------|--------------|
| `/clarify` | AI rephrases the current question differently | None |
| `/hint` | AI gives a subtle, non-answer clue | -5 pts per use |
| `/skip` | Move directly to next question | -10 pts |
| `/examples` | AI provides real-world example related to the question | None |
| `/help` | Displays command list inline in chat | None |

---

## Backend Changes

### New Endpoint: `POST /api/interview/command`

**Route:** `router.post('/command', authenticate, interviewController.handleCommand);`

**Request body:**
```json
{
  "sessionId": "ObjectId",
  "questionId": "string",
  "command": "clarify|hint|skip|examples|help"
}
```

**Response:**
```json
{
  "response": "AI-generated response text",
  "command": "clarify",
  "penalty": 0
}
```

Penalty is 0 for clarify/examples/help, -5 for hint, -10 for skip.

---

### InterviewSession Model Updates

Add to `models/InterviewSession.js`:
```javascript
commandLog: [
  {
    command: String,   // 'hint' | 'skip'
    questionId: String,
    penalty: Number,
    timestamp: { type: Date, default: Date.now }
  }
]
```

---

### Controller Logic

**`submitAnswer` (existing)** — unchanged behavior.

**`handleCommand` (new)**:
1. Validate sessionId and questionId exist
2. Route by command type
3. For `/hint` and `/skip`: apply penalty and log to session
4. Return AI-generated response
5. **Do NOT** mark question answered or advance index

---

### AI Prompt Templates

**`/clarify` prompt:**
```
You are an AI Interview Coach. The candidate asked for clarification on this question:
"{question}"

Provide a rephrased version that gives no additional advantage. Do NOT:
- Give examples of what a good answer would contain
- Reveal the expected answer structure
- Simplify the question so it's easier

Do:
- Rephrase in different words
- Break down complex terms
- Clarify what is being asked for

Keep it brief (1-2 sentences).
```

**`/hint` prompt:**
```
You are an AI Interview Coach. The candidate asked for a hint on this question:
"{question}"

Give a subtle clue that guides thinking without revealing the answer. Do NOT:
- State the answer directly
- Give the exact structure expected
- Make it trivially easy

Do:
- Point to a relevant concept
- Suggest an angle of approach
- Keep it genuinely cryptic

Keep it to 1-2 sentences.
```

**`/examples` prompt:**
```
You are an AI Interview Coach. The candidate asked for a real-world example related to this question:
"{question}"

Provide ONE concrete, relatable example from industry or daily life that illustrates the concept without answering the question itself.

Do NOT:
- Use the example to reveal the answer
- Make it trivially map to the expected answer

Keep it brief (2-3 sentences).
```

---

### Score Penalty Flow

1. `/hint` applies -5 penalty: `session.finalScore = Math.max(0, session.finalScore - 5)`
2. `/skip` applies -10 penalty: `session.finalScore = Math.max(0, session.finalScore - 10)`
3. `commandLog` records each use for evaluator context
4. In `getResult`, evaluator prompt receives `commandLog`:
```
Command usage during interview: {commandLog}
Adjust final scoring if penalty frequency indicates gaming vs genuine struggle.
```

---

## Frontend Changes

### Command Reference Display

Below the message input textarea, add a styled hint bar:

```html
<div class="command-hints">
  <span>💡 /clarify</span>
  <span>📝 /hint (-5pts)</span>
  <span>⏭️ /skip (-10pts)</span>
  <span>🌐 /examples</span>
  <span>❓ /help</span>
</div>
```

CSS: small muted text, no background, inline-flex layout.

---

### Message Sending Logic

Update `sendMessage()` in `frontend/js/interview.js`:

```javascript
function sendMessage() {
  const message = input.value.trim();
  if (!message || !interviewActive) return;

  if (message.startsWith('/')) {
    // Route to command endpoint
    handleCommand(message);
  } else {
    // Existing answer submission flow
    submitAnswer(message);
  }
}

function handleCommand(message) {
  // Parse command (strip leading slash)
  const cmd = message.slice(1).toLowerCase().trim();

  // Show user's command as message
  addMessage(message, true);
  input.value = '';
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
  .then(response => response.json())
  .then(data => {
    hideTypingIndicator();
    addMessage(data.response, false);

    if (data.penalty) {
      showToast(`Penalty applied: ${data.penalty} points`, 'warning');
    }

    setInputState(false);
    document.getElementById('userInput').focus();
  })
  .catch(error => {
    hideTypingIndicator();
    showToast('Failed to process command', 'error');
    setInputState(false);
  });
}

function submitAnswer(message) {
  // Existing answer submission logic unchanged
}
```

---

### `/help` Command Response

The backend returns a formatted list:
```
Available commands:
💡 /clarify  — Rephrase the question differently
📝 /hint     — Get a subtle clue (-5 pts per use)
⏭️ /skip     — Skip to next question (-10 pts per use)
🌐 /examples — See a real-world example
❓ /help     — Show this list
```

---

## Files to Modify

| File | Changes |
|------|---------|
| `backend/routes/interview.routes.js` | Add `/command` route |
| `backend/controllers/interview.controller.js` | Add `handleCommand` function, update `InterviewSession` reference to include `commandLog` |
| `backend/models/InterviewSession.js` | Add `commandLog` field |
| `frontend/js/interview.js` | Add command detection, `handleCommand` function, update UI |
| `frontend/html/interview.html` | Add command hints bar below input |

---

## Out of Scope

- Changing AI evaluation model or prompts beyond what's described
- Adding commands beyond the 5 specified
- Persistent command history in UI
- Undo/revert penalties
