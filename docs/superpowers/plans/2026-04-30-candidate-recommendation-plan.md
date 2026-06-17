# Candidate Recommendation System — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:subagent-driven-development` (recommended) for task-by-task implementation. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a recommendation system to WorkHub so companies can discover candidates based on hire history, similar companies' hires, and skills matching. Also add explicit "hire" tracking.

**Architecture:** Backend-first: new MongoDB models → new API endpoints → recommendation algorithm → frontend. Frontend modifies the existing `candidates.html` page with a Recommended section and new Hire action, with a preferences form accessible from the company profile.

**Tech Stack:** Node.js/Express, MongoDB/Mongoose, vanilla JS frontend

---

## File Map

### New Files
- `backend/models/CompanyHire.js` — hire record per company-candidate pair
- `backend/models/CompanyPreferences.js` — one preferences doc per company
- `backend/controllers/recommendations.controller.js` — recommendation algorithm
- `backend/routes/recommendations.routes.js` — recommendation endpoint

### Modified Files
- `backend/controllers/company.controller.js` — hire, connect, preferences handlers; fix track/rating filters
- `backend/routes/company.routes.js` — add new routes
- `backend/routes/index.js` (if exists) — register recommendations routes
- `frontend/js/script.js` — add hire/connect/preferences API calls
- `frontend/pages/candidates.html` — Recommended section, Hire button, Connect persistence
- `frontend/pages/profilecompany.html` — preferences form

---

## Phase 1: Backend Models

### Task 1: Create CompanyHire Model

**Files:**
- Create: `backend/models/CompanyHire.js`
- Test: (manual — verify with MongoDB)

- [ ] **Step 1: Create the model**

```javascript
// backend/models/CompanyHire.js
const mongoose = require('mongoose');

const companyHireSchema = new mongoose.Schema({
    companyId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    candidateId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    hiredAt: {
        type: Date,
        default: Date.now
    },
    track: {
        type: String
    },
    candidateSnapshot: {
        fullName: { type: String },
        university: { type: String },
        recommendedTrack: { type: String },
        skills: [{ type: String }]
    }
}, {
    timestamps: true
});

// Prevent duplicate hires: same company cannot hire same candidate twice
companyHireSchema.index({ companyId: 1, candidateId: 1 }, { unique: true });

module.exports = mongoose.model('CompanyHire', companyHireSchema);
```

- [ ] **Step 2: Commit**

```bash
git add backend/models/CompanyHire.js
git commit -m "feat: add CompanyHire model"
```

---

### Task 2: Create CompanyPreferences Model

**Files:**
- Create: `backend/models/CompanyPreferences.js`
- Test: (manual)

- [ ] **Step 1: Create the model**

```javascript
// backend/models/CompanyPreferences.js
const mongoose = require('mongoose');

const companyPreferencesSchema = new mongoose.Schema({
    companyId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        unique: true
    },
    preferredTracks: [{
        type: String
    }],
    preferredSkills: [{
        type: String
    }],
    industry: {
        type: String
    },
    updatedAt: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: true
});

companyPreferencesSchema.pre('save', function () {
    this.updatedAt = Date.now();
});

module.exports = mongoose.model('CompanyPreferences', companyPreferencesSchema);
```

- [ ] **Step 2: Commit**

```bash
git add backend/models/CompanyPreferences.js
git commit -m "feat: add CompanyPreferences model"
```

---

## Phase 2: Backend Endpoints

### Task 3: Add Hire, Connect, Preferences Handlers

**Files:**
- Modify: `backend/controllers/company.controller.js`

- [ ] **Step 1: Read existing controller**

```bash
cat backend/controllers/company.controller.js
```

- [ ] **Step 2: Add new imports and helper functions**

Add at top of file after existing requires:
```javascript
const CompanyHire = require('../models/CompanyHire');
const CompanyPreferences = require('../models/CompanyPreferences');
const CV = require('../models/CV');
```

Add after existing `getCandidates` function:

```javascript
// POST /api/company/hire
async function hireCandidate(req, res) {
    try {
        const { candidateId } = req.body;
        if (!candidateId) {
            return res.status(400).json({ error: 'candidateId is required' });
        }

        const candidate = await User.findById(candidateId);
        if (!candidate || candidate.accountType !== 'student') {
            return res.status(404).json({ error: 'Candidate not found' });
        }

        // Get candidate's CV for skills snapshot
        const cv = await CV.findOne({ user: candidateId });
        const skills = cv ? cv.skills : [];

        // Create hire record
        const hire = await CompanyHire.create({
            companyId: req.userId,
            candidateId,
            track: candidate.recommendedTrack ? candidate.recommendedTrack.toString() : null,
            candidateSnapshot: {
                fullName: candidate.fullName,
                university: candidate.university,
                recommendedTrack: candidate.recommendedTrack ? candidate.recommendedTrack.toString() : null,
                skills
            }
        });

        // Update company preferences with this hire's data
        const track = candidate.recommendedTrack ? candidate.recommendedTrack.toString() : null;
        const updatePrefs = {
            $addToSet: {
                preferredSkills: { $each: skills }
            }
        };
        if (track) {
            updatePrefs.$addToSet.preferredTracks = track;
        }

        await CompanyPreferences.findOneAndUpdate(
            { companyId: req.userId },
            updatePrefs,
            { upsert: true, new: true }
        );

        res.json({ hire });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({ error: 'Candidate already hired' });
        }
        console.error('Hire candidate error:', error);
        res.status(500).json({ error: 'Failed to hire candidate' });
    }
}

// POST /api/company/connect
async function connectCandidate(req, res) {
    try {
        const { candidateId } = req.body;
        if (!candidateId) {
            return res.status(400).json({ error: 'candidateId is required' });
        }

        const candidate = await User.findById(candidateId);
        if (!candidate || candidate.accountType !== 'student') {
            return res.status(404).json({ error: 'Candidate not found' });
        }

        // Store connection on the User model (add a connections array)
        const company = await User.findByIdAndUpdate(
            req.userId,
            { $addToSet: { connectedCandidates: candidateId } },
            { new: true }
        );

        res.json({ connected: true });
    } catch (error) {
        console.error('Connect candidate error:', error);
        res.status(500).json({ error: 'Failed to connect' });
    }
}

// GET /api/company/preferences
async function getPreferences(req, res) {
    try {
        const prefs = await CompanyPreferences.findOne({ companyId: req.userId });
        if (!prefs) {
            return res.json({ notSet: true });
        }
        res.json({ preferences: prefs });
    } catch (error) {
        console.error('Get preferences error:', error);
        res.status(500).json({ error: 'Failed to get preferences' });
    }
}

// PUT /api/company/preferences
async function setPreferences(req, res) {
    try {
        const { preferredTracks, preferredSkills, industry } = req.body;
        const prefs = await CompanyPreferences.findOneAndUpdate(
            { companyId: req.userId },
            {
                preferredTracks: preferredTracks || [],
                preferredSkills: preferredSkills || [],
                industry: industry || null,
                updatedAt: new Date()
            },
            { upsert: true, new: true }
        );
        res.json({ preferences: prefs });
    } catch (error) {
        console.error('Set preferences error:', error);
        res.status(500).json({ error: 'Failed to set preferences' });
    }
}

// GET /api/company/hires
async function getHires(req, res) {
    try {
        const hires = await CompanyHire.find({ companyId: req.userId })
            .populate('candidateId', 'fullName university recommendedTrack')
            .sort({ hiredAt: -1 });
        res.json({ hires });
    } catch (error) {
        console.error('Get hires error:', error);
        res.status(500).json({ error: 'Failed to get hires' });
    }
}
```

- [ ] **Step 3: Export new functions**

Find `module.exports` at bottom of file, change from:
```javascript
module.exports = {
    getCandidates,
    getCompanyProfile,
    updateCompanyProfile
};
```
to:
```javascript
module.exports = {
    getCandidates,
    getCompanyProfile,
    updateCompanyProfile,
    hireCandidate,
    connectCandidate,
    getPreferences,
    setPreferences,
    getHires
};
```

- [ ] **Step 4: Commit**

```bash
git add backend/controllers/company.controller.js
git commit -m "feat: add hire, connect, preferences handlers"
```

---

### Task 4: Fix getCandidates Filters + Register New Routes

**Files:**
- Modify: `backend/controllers/company.controller.js` (getCandidates — fix filters)
- Modify: `backend/routes/company.routes.js`
- Modify: `backend/server.js` (register new routes)

- [ ] **Step 1: Fix the getCandidates filter**

Find the `getCandidates` function. Replace the filter-building section with:

```javascript
let filter = {
    accountType: 'student',
    isOnWorkHub: true
};

if (year) filter.graduationYear = parseInt(year);

if (search) {
    filter.$or = [
        { fullName: { $regex: search, $options: 'i' } },
        { university: { $regex: search, $options: 'i' } },
        { major: { $regex: search, $options: 'i' } }
    ];
}

// Fix: apply track filter via recommendedTrack populate + match
if (track) {
    filter.recommendedTrack = { $regex: new RegExp(track, 'i') };
}
```

Note: the `rating` filter cannot be fully implemented until candidates have a rating field. For now, accept the query param but note it in response that rating filtering requires rating data to be present on candidates.

- [ ] **Step 2: Add connectedCandidates field to User model**

Modify `backend/models/User.js` — add inside the schema after `isOnWorkHub`:
```javascript
connectedCandidates: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
}]
```

- [ ] **Step 3: Register new company routes**

Open `backend/routes/company.routes.js` and add the new routes:

```javascript
const {
    getCandidates,
    getCompanyProfile,
    updateCompanyProfile,
    hireCandidate,
    connectCandidate,
    getPreferences,
    setPreferences,
    getHires
} = require('../controllers/company.controller.js');

// ... existing route: router.get('/candidates', authenticate, requireAccountType('company'), getCandidates);

// Add these routes:
router.post('/hire', authenticate, requireAccountType('company'), hireCandidate);
router.post('/connect', authenticate, requireAccountType('company'), connectCandidate);
router.get('/preferences', authenticate, requireAccountType('company'), getPreferences);
router.put('/preferences', authenticate, requireAccountType('company'), setPreferences);
router.get('/hires', authenticate, requireAccountType('company'), getHires);
```

- [ ] **Step 4: Register recommendations routes in server.js**

Add to the routes section in `backend/server.js`:
```javascript
const recommendationsRoutes = require('./routes/recommendations.routes');
app.use('/api/recommendations', recommendationsRoutes);
```

Also add import at top of server.js:
```javascript
const recommendationsRoutes = require('./routes/recommendations.routes');
```

- [ ] **Step 5: Commit**

```bash
git add backend/controllers/company.controller.js backend/models/User.js backend/routes/company.routes.js backend/server.js
git commit -m "fix: apply track filter and add new company routes"
```

---

### Task 5: Create Recommendations Controller + Route

**Files:**
- Create: `backend/controllers/recommendations.controller.js`
- Create: `backend/routes/recommendations.routes.js`

- [ ] **Step 1: Create recommendations controller**

```javascript
// backend/controllers/recommendations.controller.js
const User = require('../models/User');
const CompanyHire = require('../models/CompanyHire');
const CompanyPreferences = require('../models/CompanyPreferences');
const CV = require('../models/CV');

// Utility: Jaccard similarity between two arrays
function jaccardSimilarity(arr1, arr2) {
    if (!arr1 || arr1.length === 0 || !arr2 || arr2.length === 0) return 0;
    const set1 = new Set(arr1.map(s => s.toLowerCase()));
    const set2 = new Set(arr2.map(s => s.toLowerCase()));
    const intersection = [...set1].filter(s => set2.has(s)).length;
    const union = new Set([...arr1, ...arr2]).size;
    return union === 0 ? 0 : intersection / union;
}

// GET /api/recommendations/candidates
async function getRecommendations(req, res) {
    try {
        const limit = Math.min(parseInt(req.query.limit) || 6, 20);
        const companyId = req.userId;

        // Get company preferences
        const prefs = await CompanyPreferences.findOne({ companyId });
        if (!prefs) {
            return res.json({ recommendations: [], message: 'set_preferences' });
        }

        const preferredSkills = prefs.preferredSkills || [];
        const preferredTracks = prefs.preferredTracks || [];

        if (preferredSkills.length === 0 && preferredTracks.length === 0) {
            return res.json({ recommendations: [], message: 'set_preferences' });
        }

        // Get company's own hires (for signal 1)
        const ownHires = await CompanyHire.find({ companyId });
        const hiredCandidateIds = new Set(ownHires.map(h => h.candidateId.toString()));

        // Build hire profile from company's own hires
        const ownHireProfiles = await Promise.all(ownHires.map(async (hire) => {
            const candidate = await User.findById(hire.candidateId).populate('recommendedTrack');
            const cv = await CV.findOne({ user: hire.candidateId });
            return {
                track: candidate.recommendedTrack ? candidate.recommendedTrack.toString() : null,
                skills: cv ? cv.skills : []
            };
        }));

        // Get all candidates who are on WorkHub and not already hired by this company
        const candidates = await User.find({
            accountType: 'student',
            isOnWorkHub: true,
            _id: { $nin: [...hiredCandidateIds] }
        }).populate('recommendedTrack');

        // Get CVs for all candidates
        const candidateIds = candidates.map(c => c._id.toString());
        const cvs = await CV.find({ user: { $in: candidateIds } });
        const cvMap = {};
        cvs.forEach(cv => { cvMap[cv.user.toString()] = cv; });

        // Get all other companies' hires (for signal 2)
        const allOtherHires = await CompanyHire.find({
            companyId: { $ne: companyId }
        }).populate('candidateId');

        // Find similar companies (those with overlapping preferences)
        const allOtherPrefs = await CompanyPreferences.find({ companyId: { $ne: companyId } });
        const similarCompanies = allOtherPrefs.filter(other => {
            const hasTrackOverlap = other.preferredTracks.some(t => preferredTracks.includes(t));
            const hasSkillOverlap = other.preferredSkills.some(s => preferredSkills.map(ps => ps.toLowerCase()).includes(s.toLowerCase()));
            return hasTrackOverlap || hasSkillOverlap;
        });
        const similarCompanyIds = new Set(similarCompanies.map(p => p.companyId.toString()));

        // Score each candidate
        const scored = await Promise.all(candidates.map(async (candidate) => {
            const candidateSkills = cvMap[candidate._id.toString()]?.skills || [];
            const candidateTrack = candidate.recommendedTrack ? candidate.recommendedTrack.toString() : null;

            // Signal 1: Your hire similarity
            let signal1 = 0;
            if (ownHireProfiles.length > 0) {
                const similarities = ownHireProfiles.map(hp => {
                    const skillsSim = jaccardSimilarity(candidateSkills, hp.skills);
                    let trackSim = 0;
                    if (candidateTrack && hp.track && candidateTrack === hp.track) trackSim = 1;
                    return (skillsSim + trackSim) / 2;
                });
                signal1 = similarities.reduce((a, b) => a + b, 0) / similarities.length;
            }

            // Signal 2: Similar companies' hires
            let signal2 = 0;
            const similarHires = allOtherHires.filter(h => similarCompanyIds.has(h.companyId.toString()));
            if (similarHires.length > 0) {
                const matchedSimilar = similarHires.filter(h => {
                    const snapshot = h.candidateSnapshot;
                    if (!snapshot) return false;
                    const trackMatch = candidateTrack && snapshot.recommendedTrack === candidateTrack;
                    const skillSim = jaccardSimilarity(candidateSkills, snapshot.skills || []);
                    return trackMatch || skillSim > 0.3;
                });
                signal2 = matchedSimilar.length / similarHires.length;
            }

            // Signal 3: Skills match
            let signal3 = jaccardSimilarity(candidateSkills, preferredSkills);

            // Normalize: if some signals are missing, weight the others higher
            let weight1 = 0.33, weight2 = 0.33, weight3 = 0.33;
            const totalWeight = signal1 + signal2 + signal3;
            if (signal1 === 0 && signal2 === 0) weight3 = 0.5;
            else if (signal1 === 0 && signal3 === 0) weight2 = 0.5;
            else if (signal2 === 0 && signal3 === 0) weight1 = 0.5;
            else if (signal1 === 0) { weight2 = 0.4; weight3 = 0.4; }
            else if (signal2 === 0) { weight1 = 0.4; weight3 = 0.4; }
            else if (signal3 === 0) { weight1 = 0.4; weight2 = 0.4; }

            const matchScore = parseFloat(((weight1 * signal1 + weight2 * signal2 + weight3 * signal3)).toFixed(2));

            return {
                candidate,
                matchScore,
                signals: {
                    yourHires: parseFloat(signal1.toFixed(2)),
                    similarCompanies: parseFloat(signal2.toFixed(2)),
                    skillsMatch: parseFloat(signal3.toFixed(2))
                }
            };
        }));

        // Sort by matchScore descending
        scored.sort((a, b) => b.matchScore - a.matchScore);

        const recommendations = scored.slice(0, limit).map(r => ({
            candidate: r.candidate,
            matchScore: r.matchScore,
            signals: r.signals,
            signalLabels: [
                r.signals.yourHires > 0 ? 'Based on your hire history' : null,
                r.signals.similarCompanies > 0 ? 'Companies like yours hired this person' : null,
                r.signals.skillsMatch > 0 ? 'Matches your preferred skills' : null
            ].filter(Boolean)
        }));

        res.json({ recommendations });
    } catch (error) {
        console.error('Get recommendations error:', error);
        res.status(500).json({ error: 'Failed to get recommendations' });
    }
}

module.exports = { getRecommendations };
```

- [ ] **Step 2: Create recommendations route**

```javascript
// backend/routes/recommendations.routes.js
const express = require('express');
const router = express.Router();
const { authenticate, requireAccountType } = require('../middleware/auth.middleware');
const { getRecommendations } = require('../controllers/recommendations.controller.js');

router.get('/candidates', authenticate, requireAccountType('company'), getRecommendations);

module.exports = router;
```

- [ ] **Step 3: Commit**

```bash
git add backend/controllers/recommendations.controller.js backend/routes/recommendations.routes.js
git commit -m "feat: add recommendations endpoint with hybrid scoring"
```

---

## Phase 3: Frontend

### Task 6: Add API Calls to script.js

**Files:**
- Modify: `frontend/js/script.js`

- [ ] **Step 1: Read the end of script.js to find where to add new API methods**

```bash
tail -60 frontend/js/script.js
```

- [ ] **Step 2: Add new API methods before the closing brackets**

Add these methods to the `window.api` or global scope (append before the closing `};` of the main object, or add as separate functions after the existing api object):

```javascript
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
```

Find the existing API object (near the bottom of script.js) and add these as properties, or add them as standalone functions. The key is that they're accessible from `candidates.html`'s inline script.

- [ ] **Step 3: Expose on window for inline script access**

Make sure all new functions are attached to `window` so `candidates.html` inline script can call them:

```javascript
window.hireCandidate = hireCandidate;
window.connectCandidate = connectCandidate;
window.getPreferences = getPreferences;
window.setPreferences = setPreferences;
window.getHires = getHires;
window.getRecommendations = getRecommendations;
```

- [ ] **Step 4: Commit**

```bash
git add frontend/js/script.js
git commit -m "feat: add hire/connect/preferences/recommendations API calls"
```

---

### Task 7: Update candidates.html — Recommended Section + Hire Button

**Files:**
- Modify: `frontend/pages/candidates.html`

This is the largest task. Read the file first, then make the following changes:

- [ ] **Step 1: Read candidates.html to understand current structure**

```bash
cat frontend/pages/candidates.html
```

- [ ] **Step 2: Add Recommended section HTML**

Find the filter bar and results count. Add the Recommended section immediately after the filter bar and results count, before the candidate grid:

```html
<!-- Recommended Section -->
<div id="recommendedSection" class="recommended-section" style="display:none;">
    <div class="recommended-header">
        <h3 class="section-title">
            <span style="color:#667eea">★</span> Recommended for you
        </h3>
        <p class="section-subtitle">Based on your hiring history and similar companies</p>
    </div>
    <div id="recommendedGrid" class="recommended-grid">
        <!-- Recommended cards injected here -->
    </div>
    <div id="preferencesPrompt" class="preferences-prompt" style="display:none;">
        <p>Set your hiring preferences to get personalized recommendations.</p>
        <button class="btn-primary" onclick="openPreferencesModal()">Set Preferences</button>
    </div>
</div>

<div class="divider"></div>
```

- [ ] **Step 3: Add styles for Recommended section**

Add to the existing `<style>` block in `candidates.html`:

```css
.recommended-section { margin-bottom: 24px; }
.recommended-header { margin-bottom: 16px; }
.section-title { font-size: 18px; font-weight: 700; color: #fff; margin-bottom: 4px; }
.section-subtitle { font-size: 12px; color: #666; }
.recommended-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 14px; }
.divider { height: 1px; background: #2a2a4a; margin: 24px 0; }
.preferences-prompt { text-align: center; padding: 24px; background: #1a1a2e; border-radius: 10px; }
.match-bar { height: 4px; background: #2a2a4a; border-radius: 2px; margin: 8px 0; }
.match-bar-fill { height: 4px; border-radius: 2px; background: linear-gradient(90deg, #667eea, #764ba2); }
.signal-label { font-size: 10px; color: #667eea; }
.card-hired { border-color: #22c55e33 !important; box-shadow: 0 0 12px #22c55e22; }
```

- [ ] **Step 4: Update candidate card template to include Hire button**

Find the card template in the inline JS. In the `buildCandidateCard` function, change the buttons section from:
```javascript
<button class="btn secondary" onclick="viewProfile('${c.id}')">View Profile</button>
<button class="btn primary" onclick="toggleConnect('${c.id}')" id="connect-${c.id}">${connected.has(c.id) ? 'Connected' : 'Connect'}</button>
```
to:
```javascript
<button class="btn secondary" onclick="viewProfile('${c.id}')">View Profile</button>
<button class="btn secondary" onclick="toggleConnect('${c.id}')" id="connect-${c.id}">${connected.has(c.id) ? 'Connected' : 'Connect'}</button>
<button class="btn hire-btn" onclick="hireCandidate('${c.id}')" id="hire-${c.id}">Hire</button>
```

Add the `hire-btn` style:
```css
.hire-btn { border: 1px solid #22c55e; color: #22c55e; background: transparent; }
.hire-btn:hover { background: #22c55e22; }
.hire-btn.hired { border-color: #22c55e; color: #22c55e; background: #22c55e22; cursor: default; }
```

- [ ] **Step 5: Add Hire confirmation modal**

Add to the HTML body (before closing `</body>`):
```html
<div id="hireModal" class="modal" style="display:none; position:fixed; top:0; left:0; width:100%; height:100%; background:#0008; z-index:1000; align-items:center; justify-content:center;">
    <div class="modal-content" style="background:#1a1a2e; border-radius:12px; padding:24px; max-width:400px; width:90%;">
        <h3 style="color:#fff; margin-bottom:8px;">Confirm Hire</h3>
        <p id="hireModalText" style="color:#888; margin-bottom:20px;">Mark this candidate as hired?</p>
        <div style="display:flex; gap:12px; justify-content:flex-end;">
            <button class="btn secondary" onclick="closeHireModal()">Cancel</button>
            <button class="btn primary" onclick="confirmHire()">Confirm Hire</button>
        </div>
    </div>
</div>
```

Add modal JS:
```javascript
let pendingHireId = null;
function openHireModal(id, name) {
    pendingHireId = id;
    document.getElementById('hireModalText').textContent = `Mark ${name} as hired?`;
    document.getElementById('hireModal').style.display = 'flex';
}
function closeHireModal() {
    pendingHireId = null;
    document.getElementById('hireModal').style.display = 'none';
}
async function confirmHire() {
    if (!pendingHireId) return;
    try {
        await window.hireCandidate(pendingHireId);
        // Update card UI
        const btn = document.getElementById('hire-' + pendingHireId);
        if (btn) {
            btn.textContent = 'Hired ✓';
            btn.classList.add('hired');
            btn.disabled = true;
        }
        // Hide from recommended section
        const card = document.querySelector(`[data-candidate-id="${pendingHireId}"]`);
        if (card) card.style.display = 'none';
        toast.show('Candidate marked as hired!', 'success');
    } catch (e) {
        toast.show(e.message, 'error');
    }
    closeHireModal();
}
```

- [ ] **Step 6: Wire up Hire button click**

Modify the candidate card Hire button onclick from `hireCandidate(id)` to `openHireModal(id, name)` in the template. The actual `window.hireCandidate` call happens in `confirmHire`.

- [ ] **Step 7: Add Recommended section loader**

In the page's inline JS initialization section (where `loadCandidates` is called), add:

```javascript
async function loadRecommendations() {
    try {
        const data = await window.getRecommendations(6);
        const section = document.getElementById('recommendedSection');
        const grid = document.getElementById('recommendedGrid');
        const prompt = document.getElementById('preferencesPrompt');

        if (data.message === 'set_preferences') {
            section.style.display = 'block';
            grid.style.display = 'none';
            prompt.style.display = 'block';
            return;
        }

        if (!data.recommendations || data.recommendations.length === 0) {
            section.style.display = 'none';
            return;
        }

        section.style.display = 'block';
        prompt.style.display = 'none';
        grid.innerHTML = data.recommendations.map(rec => buildRecommendedCard(rec)).join('');

        function buildRecommendedCard(rec) {
            const c = rec.candidate;
            const score = Math.round(rec.matchScore * 100);
            const labels = rec.signalLabels.map(l => `<div class="signal-label">• ${l}</div>`).join('');
            return `
                <div class="candidate-card recommended-card" data-candidate-id="${c._id}" style="border-color:#667eea33;">
                    <div class="card-header-row">
                        <div class="avatar" style="background:${getAvatarColor(c.fullName)}">${getInitials(c.fullName)}</div>
                        <div class="card-info">
                            <div class="card-name">${c.fullName}</div>
                            <div class="card-meta">${c.major || ''} · ${c.university || ''} · Class of ${c.graduationYear || ''}</div>
                        </div>
                        <div class="card-rating">★ ${(c.rating || 4.0).toFixed(1)}</div>
                    </div>
                    <div class="match-info">
                        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
                            <span style="font-size:12px;color:#fff;font-weight:600;">${score}% match</span>
                            ${labels}
                        </div>
                        <div class="match-bar"><div class="match-bar-fill" style="width:${score}%"></div></div>
                    </div>
                    <div class="card-actions">
                        <button class="btn secondary" onclick="viewProfile('${c._id}')">View Profile</button>
                        <button class="btn secondary" onclick="toggleConnect('${c._id}')">Connect</button>
                        <button class="btn hire-btn" onclick="openHireModal('${c._id}', '${c.fullName}')">Hire</button>
                    </div>
                </div>
            `;
        }
    } catch (e) {
        console.error('Failed to load recommendations', e);
    }
}

// Load recommendations on page init (if company is logged in)
if (auth.user && auth.user.accountType === 'company') {
    loadRecommendations();
}
```

- [ ] **Step 8: Helper functions**

Make sure these helper functions exist (add to inline script if missing):
- `getInitials(name)` — returns initials from full name
- `getAvatarColor(name)` — returns gradient class string

- [ ] **Step 9: Commit**

```bash
git add frontend/pages/candidates.html
git commit -m "feat: add Recommended section and Hire button to candidates page"
```

---

### Task 8: Add Preferences Form to profilecompany.html

**Files:**
- Modify: `frontend/pages/profilecompany.html`

- [ ] **Step 1: Read the file**

```bash
cat frontend/pages/profilecompany.html
```

- [ ] **Step 2: Add preferences section**

Add a new section inside the main content area, or add a modal trigger button. The cleanest approach is to add a "Hiring Preferences" section near the profile form:

```html
<div class="preferences-section" style="background:#1a1a2e;border-radius:12px;padding:20px;margin-bottom:20px;">
    <h3 style="color:#fff;margin-bottom:16px;">Hiring Preferences</h3>
    <p style="color:#888;font-size:13px;margin-bottom:16px;">Set the tracks and skills you're looking for so we can recommend the best candidates for you.</p>

    <div class="form-group">
        <label style="color:#ccc;font-size:13px;margin-bottom:8px;display:block;">Preferred Tracks</label>
        <div id="trackCheckboxes" style="display:flex;flex-wrap:wrap;gap:10px;">
            <!-- Options injected by JS -->
        </div>
    </div>

    <div class="form-group" style="margin-top:16px;">
        <label style="color:#ccc;font-size:13px;margin-bottom:8px;display:block;">Preferred Skills</label>
        <div id="skillsInput" style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;min-height:40px;padding:8px;background:#0f0f1a;border:1px solid #2a2a4a;border-radius:6px;">
            <!-- Tags injected by JS -->
            <input type="text" id="skillInput" placeholder="Type a skill and press Enter" style="background:transparent;border:none;outline:none;color:#fff;font-size:13px;min-width:180px;">
        </div>
    </div>

    <div class="form-group" style="margin-top:16px;">
        <label style="color:#ccc;font-size:13px;margin-bottom:8px;display:block;">Industry</label>
        <select id="industrySelect" style="width:100%;padding:8px 12px;background:#0f0f1a;border:1px solid #2a2a4a;border-radius:6px;color:#fff;font-size:13px;">
            <option value="">Select industry</option>
            <option value="Technology">Technology</option>
            <option value="Finance">Finance</option>
            <option value="Healthcare">Healthcare</option>
            <option value="Education">Education</option>
            <option value="Retail">Retail</option>
            <option value="Media">Media</option>
            <option value="Other">Other</option>
        </select>
    </div>

    <button class="btn primary" style="margin-top:20px;" onclick="savePreferences()">Save Preferences</button>
</div>
```

- [ ] **Step 3: Add JavaScript for preferences form**

Add inline script:
```javascript
const AVAILABLE_TRACKS = [
    'Software Engineering', 'DevOps', 'Cybersecurity', 'AI/ML',
    'Data Science & Analytics', 'Cloud Infrastructure', 'Mobile App Development',
    'Product Management', 'Quality Assurance', 'Data Engineering'
];

let currentSkills = [];

async function loadPreferences() {
    try {
        const data = await window.getPreferences();
        if (data.notSet) return;

        const prefs = data.preferences;
        // Set track checkboxes
        if (prefs.preferredTracks) {
            prefs.preferredTracks.forEach(t => {
                const cb = document.querySelector(`input[name="track"][value="${t}"]`);
                if (cb) cb.checked = true;
            });
        }
        // Set industry
        if (prefs.industry) {
            document.getElementById('industrySelect').value = prefs.industry;
        }
        // Set skills
        if (prefs.preferredSkills) {
            currentSkills = prefs.preferredSkills;
            renderSkills();
        }
    } catch (e) {
        console.error('Failed to load preferences', e);
    }
}

function renderTrackCheckboxes() {
    const container = document.getElementById('trackCheckboxes');
    if (!container) return;
    container.innerHTML = AVAILABLE_TRACKS.map(track => `
        <label style="display:flex;align-items:center;gap:6px;cursor:pointer;font-size:12px;color:#ccc;">
            <input type="checkbox" name="track" value="${track}" style="accent-color:#667eea;">
            ${track}
        </label>
    `).join('');
}

function renderSkills() {
    const container = document.getElementById('skillsInput');
    if (!container) return;
    const input = document.getElementById('skillInput');
    container.innerHTML = currentSkills.map(skill => `
        <span class="skill-tag" style="display:inline-flex;align-items:center;gap:4px;background:#2a2a4a;color:#ccc;font-size:12px;padding:4px 8px;border-radius:12px;">
            ${skill}
            <span onclick="removeSkill('${skill}')" style="cursor:pointer;color:#888;">×</span>
        </span>
    `).join('') + `<input type="text" id="skillInput" placeholder="Type a skill and press Enter" style="background:transparent;border:none;outline:none;color:#fff;font-size:13px;min-width:180px;">`;
    document.getElementById('skillInput').addEventListener('keydown', handleSkillInput);
}

function handleSkillInput(e) {
    if (e.key === 'Enter') {
        e.preventDefault();
        const val = e.target.value.trim();
        if (val && !currentSkills.includes(val)) {
            currentSkills.push(val);
            renderSkills();
        }
    }
}

function removeSkill(skill) {
    currentSkills = currentSkills.filter(s => s !== skill);
    renderSkills();
}

async function savePreferences() {
    const selectedTracks = [...document.querySelectorAll('input[name="track"]:checked')].map(cb => cb.value);
    const industry = document.getElementById('industrySelect').value;
    try {
        await window.setPreferences(selectedTracks, currentSkills, industry);
        toast.show('Preferences saved!', 'success');
    } catch (e) {
        toast.show('Failed to save preferences', 'error');
    }
}

// Init
renderTrackCheckboxes();
loadPreferences();

// Skill input handling
document.getElementById('skillInput')?.addEventListener('keydown', handleSkillInput);
```

- [ ] **Step 4: Commit**

```bash
git add frontend/pages/profilecompany.html
git commit -m "feat: add hiring preferences form to company profile page"
```

---

## Spec Coverage Check

| Spec Section | Tasks |
|-------------|-------|
| CompanyHire model | Task 1 |
| CompanyPreferences model | Task 2 |
| POST /api/company/hire | Task 3 |
| POST /api/company/connect | Task 3 |
| GET /api/company/preferences | Task 3 |
| PUT /api/company/preferences | Task 3 |
| GET /api/company/hires | Task 3 |
| GET /api/recommendations/candidates | Task 5 |
| Fix /api/company/candidates filters | Task 4 |
| Recommended section UI | Task 7 |
| Hire button + modal | Task 7 |
| Connect persistence | Task 7 |
| Preferences form | Task 8 |

All spec sections covered. No gaps.

---

## Type Consistency Check

- `jaccardSimilarity` defined in Task 5 controller → used consistently
- `hireCandidate(candidateId)` — candidateId is string (MongoDB `_id`)
- `CompanyHire.candidateSnapshot.skills` is `[String]`
- All new endpoints use `authenticate` + `requireAccountType('company')` middleware
- Frontend API functions match backend signatures exactly
