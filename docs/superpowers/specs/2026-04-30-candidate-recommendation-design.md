# Candidate Recommendation System + Hire Tracking

**Date:** 2026-04-30
**Status:** Draft

---

## 1. Overview

Add a recommendation system to the WorkHub candidates page so companies can discover candidates based on (1) their own hire history, (2) what similar companies have hired, and (3) skills matching against company hiring preferences. Also add the ability for companies to explicitly mark candidates as "hired" on the platform.

---

## 2. Data Model Additions

### 2.1 CompanyHire Model

Tracks every hire a company makes on the platform.

```javascript
{
  companyId: ObjectId (ref: User),
  candidateId: ObjectId (ref: User),
  hiredAt: Date,
  track: String,            // candidate's recommendedTrack at time of hire
  candidateSnapshot: {
    fullName: String,
    university: String,
    recommendedTrack: String,
    skills: [String]
  }
}
```

### 2.2 CompanyPreferences Model

One record per company — stores hiring preferences for skills-based matching.

```javascript
{
  companyId: ObjectId (ref: User, unique),
  preferredTracks: [String],    // e.g. ["Full Stack", "UI/UX"]
  preferredSkills: [String],     // e.g. ["React", "Node.js", "Figma"]
  industry: String,
  updatedAt: Date
}
```

### 2.3 Hire Signal Update Logic

When a company marks a candidate as hired:
1. A `CompanyHire` record is created
2. The company's `CompanyPreferences` is updated: preferredTracks and preferredSkills are extended to include the hired candidate's track and skills (if not already present)

---

## 3. Backend Changes

### 3.1 New Endpoints

#### `GET /api/recommendations/candidates`
- **Auth:** company only
- **Query params:** `limit` (default 6)
- **Returns:** top N recommended candidates with per-signal scores and a combined match percentage
- **Score formula:** equal weight (33% each):
  - Signal 1 (Your hires): cosine similarity between candidate profile and company's hire history profile
  - Signal 2 (Similar companies): % of similar-preference companies that hired someone with overlapping profile
  - Signal 3 (Skills match): Jaccard similarity between candidate CV.skills and company preferredSkills
- **Response:**
```json
{
  "recommendations": [
    {
      "candidate": { /* full User object */ },
      "matchScore": 0.87,
      "signals": {
        "yourHires": 0.92,
        "similarCompanies": 0.85,
        "skillsMatch": 0.83
      },
      "signalLabels": ["Based on your hire history", "Companies like yours hired this person", "Matches your preferred skills"]
    }
  ]
}
```
- **Edge cases:**
  - No hire history → signal 1 = 0, other signals weighted higher
  - No CompanyPreferences set → prompt to set preferences, return empty
  - Already-hired candidates excluded

#### `POST /api/company/hire`
- **Auth:** company only
- **Body:** `{ candidateId }`
- Creates a `CompanyHire` record
- Updates `CompanyPreferences.preferredTracks` and `preferredSkills` with hired candidate data
- Returns the new hire record

#### `GET /api/company/preferences`
- **Auth:** company only
- Returns the company's `CompanyPreferences` or `{ notSet: true }`

#### `PUT /api/company/preferences`
- **Auth:** company only
- **Body:** `{ preferredTracks: [String], preferredSkills: [String], industry: String }`
- Upserts `CompanyPreferences` for the company

#### `GET /api/company/hires`
- **Auth:** company only
- Returns all `CompanyHire` records for the authenticated company, newest first

#### `POST /api/company/connect`
- **Auth:** company only
- **Body:** `{ candidateId }`
- Records a connection between company and candidate (used for future signal 2 calculation)
- Returns `{ connected: true }`

### 3.2 Modified Endpoints

#### `GET /api/company/candidates`
- Fix: `track` query param was accepted but never applied to the MongoDB filter — apply it via `recommendedTrack` populate + match
- Fix: `rating` query param accepted but not used — add to filter (rating stored on candidate via quiz result or placeholder)
- Both filters should work alongside existing `year` and `search` filters

---

## 4. Frontend Changes

### 4.1 Recommended Section (`candidates.html`)

New section pinned above the regular candidate grid:

```
★ Recommended for you

[Recommended cards — Option B layout: full-width grid cards with match bar]

───────────────── divider ──────────────────

[Regular filtered results continue below]
```

- Fetches from `GET /api/recommendations/candidates`
- Cards show:
  - Match score bar (e.g. 92%) with visual fill
  - Signal labels (which signals drove the recommendation)
  - All 3 CTAs: View Profile / Connect / Hire
- Recommended section hidden if no preferences set (show setup prompt instead)
- If no recommendations possible (cold start), show prompt to set preferences

### 4.2 Hire Button

On all candidate cards (recommended + regular grid):
- **View Profile** — existing placeholder, should link to student profile
- **Connect** — existing button, now persists via `POST /api/company/connect`
- **Hire** — new button (green border, secondary style)

Hire flow:
1. Click "Hire" → confirmation modal: "Mark [Name] as hired?"
2. Confirm → `POST /api/company/hire`
3. On success: button becomes "Hired ✓" (disabled), card gets subtle green border glow
4. Card removed from Recommended section (already hired = not recommended)

### 4.3 Company Preferences Form

Fields:
- **Preferred tracks** — multi-select checkboxes from the 10 available tracks
- **Preferred skills** — tag input (type to add, X to remove)
- **Industry** — single select (copied from company profile, editable)

Appears as:
- A modal triggered from a "Set preferences" banner shown on candidates page when preferences not set
- An edit button accessible from the company home or profile page

### 4.4 Connect Persistence

`POST /api/company/connect` replaces the current client-side-only connected state.
On page load, company sees which candidates are already connected (fetched from backend).

---

## 5. Recommendation Algorithm

### 5.1 Signal 1 — Your Hire Similarity (weight: 33%)

```
hireProfile = { tracks: [], skills: [] }  // aggregated from all CompanyHire records for this company

candidateProfile = {
  tracks: [candidate.recommendedTrack],
  skills: candidate.CV.skills || []
}

score = jaccardSimilarity(candidateProfile, hireProfile)
```

### 5.2 Signal 2 — Similar Companies' Hires (weight: 33%)

```
similarCompanies = companies whose CompanyPreferences.preferredTracks ∩ myPreferredTracks > 0
                  AND CompanyPreferences.preferredSkills ∩ myPreferredSkills > 0

theirHires = CompanyHire records where companyId ∈ similarCompanies

score = % of theirHires where hiredCandidate matches candidate's profile (track + skills overlap)
```

### 5.3 Signal 3 — Skills Match (weight: 33%)

```
score = jaccardSimilarity(candidate.CV.skills, company.preferredSkills)
```

### 5.4 Final Score

```
finalScore = (signal1 + signal2 + signal3) / 3
```

Candidates sorted descending by `finalScore`. Top `limit` returned (default 6).

---

## 6. Edge Cases

| Situation | Behavior |
|-----------|----------|
| No CompanyPreferences set | Show setup prompt, recommendations hidden |
| New company, no hires | Signal 1 = 0; signals 2+3 get more weight |
| Candidate has no CV | Signal 3 skipped; signals 1+2 weighted 50% each |
| No similar companies found | Signal 2 = 0; signals 1+3 weighted 50% each |
| Candidate already hired | Excluded from recommendations, shown as "Already hired" on card |
| Hire creates circular preferences | Preferences grow monotonically; no removal logic needed initially |

---

## 7. API Summary

| Method | Endpoint | Auth | Purpose |
|--------|----------|------|---------|
| GET | `/api/recommendations/candidates` | company | Fetch recommended candidates |
| POST | `/api/company/hire` | company | Mark candidate as hired |
| GET | `/api/company/preferences` | company | Get preferences |
| PUT | `/api/company/preferences` | company | Set/update preferences |
| GET | `/api/company/hires` | company | Company's hire history |
| POST | `/api/company/connect` | company | Record connection |
| GET | `/api/company/candidates` | company | Regular candidate listing (fixed) |

---

## 8. Files to Create/Modify

### New Files
- `backend/models/CompanyHire.js`
- `backend/models/CompanyPreferences.js`
- `backend/routes/recommendations.routes.js`
- `backend/controllers/recommendations.controller.js`
- `frontend/js/recommendations.js` (new JS module for recommendation UI)

### Modified Files
- `backend/routes/company.routes.js` — add hire/connect/preferences endpoints
- `backend/controllers/company.controller.js` — add hire/connect/preferences handlers, fix filters
- `backend/models/User.js` — add hireCount field (optional counter)
- `frontend/pages/candidates.html` — add Recommended section, Hire button, Connect persistence
- `frontend/pages/profilecompany.html` — add/edit preferences form
- `frontend/js/script.js` — add connect API call
