# Code to Career - Backend API

Backend API server for the Code to Career platform.

## Setup

1. **Install dependencies:**
   ```bash
   cd backend
   npm install
   ```

2. **Configure environment:**
   - Edit `.env` file
   - Add your MongoDB connection string
   - Add your OpenAI API key (optional)

3. **Seed database:**
   ```bash
   npm run seed
   ```

4. **Start server:**
   ```bash
   npm run dev   # Development with nodemon
   npm start     # Production
   ```

Server will run on: `http://localhost:5000`

## API Endpoints

### Authentication
- `POST /api/auth/signup` - Create new account
- `POST /api/auth/login` - User login
- `POST /api/auth/logout` - User logout
- `GET /api/auth/me` - Get current user

### Quiz
- `GET /api/quiz` - Get personalized quiz questions
- `POST /api/quiz/submit` - Submit quiz answers
- `GET /api/quiz/result` - Get quiz results

### Tracks
- `GET /api/tracks` - Get all career tracks
- `GET /api/tracks/:id` - Get specific track
- `GET /api/tracks/:id/courses` - Get track courses
- `GET /api/tracks/lectures/:id` - Get lecture  content



### Interview-Simulation
- `POST /api/interview/start` - Start interview
- `POST /api/interview/answer` -Submit answer
- `GET /api/interview/result/:id` -Result


## Environment Variables

```env
MONGO_URI=mongodb://localhost:27017/code-to-career
PORT=5000
JWT_SECRET=your-jwt-secret
OPENAI_API_KEY=your-openai-key
```

## Tech Stack

- **Node.js** + **Express** - Server framework
- **MongoDB** + **Mongoose** - Database
- **JWT** - Authentication
- **OpenAI GPT-4** - AI features
- **bcryptjs** - Password hashing
