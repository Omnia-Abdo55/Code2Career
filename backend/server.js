const express = require('express');
const dotenv = require('dotenv');
const cors = require('cors');
const helmet = require('helmet');
const mongoose = require('mongoose');
const rateLimit = require('express-rate-limit');

dotenv.config();

const app = express();


//  Middleware
app.use(cors({
    origin: [
        'http://localhost:3000',
        'http://127.0.0.1:3000',
        'http://localhost:5500',
        'http://127.0.0.1:5500',
        'null'
    ],
    credentials: true
}));
// Security
app.use(helmet({ contentSecurityPolicy: false }));
// ── Rate Limiting ──
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 10,
    message: { error: 'Too many attempts, please try again later.' }
});

const aiLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    max: 20,
    message: { error: 'AI request limit reached, please try again in an hour.' }
});

app.use('/api/auth/login', authLimiter);
app.use('/api/auth/signup', authLimiter);
app.use('/api/quiz/submit', aiLimiter);
app.use('/api/interview/start', aiLimiter);
app.use('/api/interview/result', aiLimiter);
// Parse requests
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

//  Request logger
app.use((req, res, next) => {
    console.log(`${req.method} ${req.url}`);
    next();
});

//  All Routes
const authRoutes = require('./routes/auth.routes');
const quizRoutes = require('./routes/quiz.routes');
const tracksRoutes = require('./routes/tracks.routes');
const interviewRoutes = require('./routes/interview.routes');
const profileRoutes = require('./routes/profile.routes');
const companyRoutes = require('./routes/company.routes');
const cvRoutes = require('./routes/cv.routes');
const recommendationsRoutes = require('./routes/recommendations.routes');
const feedbackRoutes = require('./routes/feedback.routes');
const adminRoutes = require('./routes/admin.routes');


app.use('/api/auth', authRoutes);
app.use('/api/quiz', quizRoutes);
app.use('/api/tracks', tracksRoutes);
app.use('/api/interview', interviewRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/company', companyRoutes);
app.use('/api/cv', cvRoutes);
app.use('/api/recommendations', recommendationsRoutes);

app.use('/api/feedback', feedbackRoutes);
app.use('/api/admin', adminRoutes);


//  Health check
app.get('/api/health', (req, res) => {
    res.json({
        status: 'OK',
        message: 'Backend is running!',
        timestamp: new Date().toISOString(),
        routes: [
            'POST /api/auth/signup',
            'POST /api/auth/login',
            'GET  /api/auth/me',
            'GET  /api/quiz',
            'POST /api/quiz/submit',
            'GET  /api/quiz/result',
            'GET  /api/tracks',
            'GET  /api/tracks/:id',
            'POST /api/interview/start',
            'POST /api/interview/answer',
            'GET  /api/interview/result/:sessionId',
            'GET  /api/profile',
            'PUT  /api/profile',
            'GET  /api/company/candidates',
            'GET  /api/company/profile',
            'PUT  /api/company/profile'
        ]
    });
});

//  404 handler
app.use((req, res) => {
    res.status(404).json({ error: `Route ${req.url} not found` });
});

//  Error handler
app.use((err, req, res, next) => {
    console.error('Server error:', err.stack);
    res.status(500).json({ error: 'Internal server error' });
});

//  Start server
const startServer = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log('✅ Connected to MongoDB');

        const PORT = process.env.PORT || 5000;
        app.listen(PORT, () => {
            console.log(`🚀 Server running on port ${PORT}`);
            console.log(`🏥 Health: http://localhost:${PORT}/api/health`);
        });
    } catch (error) {
        console.error('❌ MongoDB connection failed:', error.message);
        process.exit(1);
    }
};

startServer();