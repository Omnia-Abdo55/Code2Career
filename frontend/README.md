# Code to Career - Frontend

Frontend application for the Code to Career platform.

## Setup

1. **Start development server:**
   ```bash
   cd frontend
   npm run dev
   ```

   Alternative with Python:
   ```bash
   python3 -m http.server 3000
   ```

2. **Configure backend URL:**
   - Backend API should be running on `http://localhost:5000`
   - API URL is configured in `js/script.js`

Frontend will be available at: `http://localhost:3000`

## Features

- **Authentication** - Student and company signup/login
- **Interest Quiz** - AI-powered career matching quiz
- **Career Roadmaps** - Learning paths for 4 tech tracks
- **Responsive Design** - Works on all devices

## Project Structure

```
frontend/
├── index.html          # Landing page
├── login.html          # Login page
├── signup.html         # Signup page
├── css/
│   └── style.css       # Styles
├── js/
│   ├── script.js       # Main auth & UI logic
│   └── quiz.js         # Quiz functionality
└── pages/
    ├── quiz.html       # Quiz interface
    ├── student-home.html
    └── ...other pages
```

## Tech Stack

- **HTML5** + **CSS3** - Structure & styling
- **Vanilla JavaScript** - No framework needed
- **Fetch API** - Backend communication

## Configuration

The frontend communicates with the backend API at `http://localhost:5000`.

To change the API URL, update `API_BASE_URL` in:
- `js/script.js`
- `js/quiz.js`
