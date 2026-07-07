# Code to Career Platform

A full-stack platform connecting students with companies.

## Features
- AI-powered career track quiz
- Roadmap recommendation system
- AI interview & evaluation chatbot
- CV & Portfolio builder
- Work Hub for students
- Company hiring dashboard
- Admin dashboard
- Recommendation engine

## Tech Stack
- **Backend**: Node.js, Express, MongoDB, OpenAI API
- **Frontend**: HTML, CSS, Vanilla JavaScript

## Setup

### 1. Clone the repository
git clone https://github.com/your-username/code-to-career.git
cd code-to-career

### 2. Install backend dependencies
cd backend
npm install

### 3. Configure environment variables
cp .env.example .env
# Edit .env and fill in your values

### 4. Seed the database
npm run seed
node seeds/adminSeeder.js

### 5. Start the backend
npm run dev

### 6. Start the frontend
cd ../frontend
python3 -m http.server 3000

## Environment Variables
See `backend/.env.example` for required variables.