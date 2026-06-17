const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { generateQuizQuestions } = require('../services/openai.service');
const InterestQuiz = require('../models/InterestQuiz');

/**
 * Signup controller
 */
async function signup(req, res) {
    try {
        console.log('📝 Signup request received:', {
            email: req.body.email,
            accountType: req.body.accountType,
            hasPassword: !!req.body.password
        });

        const { email, password, accountType } = req.body;

        // Manual validation
        if (!email || !password || !accountType) {
            console.log('❌ Missing required fields');
            return res.status(400).json({ error: 'Email, password, and account type are required' });
        }

        if (password.length < 6) {
            console.log('❌ Password too short');
            return res.status(400).json({ error: 'Password must be at least 6 characters' });
        }

        if (!['student', 'company'].includes(accountType)) {
            console.log('❌ Invalid account type');
            return res.status(400).json({ error: 'Account type must be student or company' });
        }

        // Student-specific validation
        if (accountType === 'student') {
            const { fullName, university, major, graduationYear, aboutYou } = req.body;
            if (!fullName || !university || !major || !graduationYear || !aboutYou) {
                console.log('❌ Missing required student fields');
                return res.status(400).json({ error: 'All student fields are required' });
            }
        }

        // Check if user already exists
        console.log('🔍 Checking for existing user...');
        const existingUser = await User.findOne({ email });
        if (existingUser) {
            console.log('❌ Email already registered:', email);
            return res.status(400).json({ error: 'Email already registered' });
        }

        // Hash password
        console.log('🔐 Hashing password...');
        const hashedPassword = await bcrypt.hash(password, 10);

        // Create user object based on account type
        const userData = {
            email,
            password: hashedPassword,
            accountType
        };

        if (accountType === 'student') {
            userData.fullName = req.body.fullName;
            userData.university = req.body.university;
            userData.major = req.body.major;
            userData.graduationYear = req.body.graduationYear;
            userData.phone = req.body.phone;
            userData.aboutYou = req.body.aboutYou;
        } else if (accountType === 'company') {
            userData.companyName = req.body.companyName;
            userData.contactPerson = req.body.contactPerson;
            userData.businessType = req.body.businessType;
            userData.industryType = req.body.industryType;
            userData.companySize = req.body.companySize;
            userData.website = req.body.website;
            userData.location = req.body.location;
            userData.phone = req.body.phone;
            userData.description = req.body.description;
        }

        console.log('📝 Creating user with data:', {
            email: userData.email,
            accountType: userData.accountType,
            fullName: userData.fullName
        });

        // Create user
        try {
            console.log('💾 Saving user to database...');
            const user = await User.create(userData);
            console.log('✅ User created successfully:', user.email);

            // If student, try to generate quiz questions using AI (optional)
            if (accountType === 'student' && userData.aboutYou) {
                try {
                    console.log('🤖 Attempting AI quiz generation...');
                    // Check if OpenAI API key is configured
                    if (!process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY === 'your-openai-api-key-here') {
                        console.log('⚠️  OpenAI API key not configured. Skipping quiz generation.');
                    } else {
                        const questions = await generateQuizQuestions(userData.aboutYou);

                        // Save quiz questions
                        await InterestQuiz.create({
                            user: user._id,
                            questions
                        });
                        console.log('✅ Quiz generated successfully for user:', user.email);
                    }
                } catch (aiError) {
                    console.error('⚠️  Failed to generate quiz questions:', aiError.message);
                    // Don't fail signup if AI generation fails - user can take quiz later
                }
            }

            // Generate JWT token
            console.log('🔑 Generating JWT token...');
            const token = jwt.sign(
                { userId: user._id, accountType: user.accountType },
                process.env.JWT_SECRET,
                { expiresIn: '7d' }
            );

            // Return user data (without password)
            const userResponse = {
                id: user._id,
                email: user.email,
                accountType: user.accountType,
                fullName: user.fullName,
                university: user.university,
                major: user.major,
                graduationYear: user.graduationYear,
                phone: user.phone,
                aboutYou: user.aboutYou,
                companyName: user.companyName,
                businessType: user.businessType,
                industryType: user.industryType,
                companySize: user.companySize,
                website: user.website,
                location: user.location,
                contactPerson: user.contactPerson,
                description: user.description,
                quizCompleted: user.quizCompleted,
                recommendedTrack: user.recommendedTrack,
                isOnWorkHub: user.isOnWorkHub,
                workHubUploadedAt: user.workHubUploadedAt
            };

            console.log('✅ Signup successful for:', user.email);

            res.status(201).json({
                message: 'Account created successfully',
                token,
                user: userResponse
            });
        } catch (innerError) {
            console.error('❌ Error during user creation/flow:', innerError);
            throw innerError;
        }
    } catch (error) {
        console.error('❌ Signup error:', error);
        console.error('Error stack:', error.stack);
        res.status(500).json({ error: 'Failed to create account: ' + error.message });
    }
}

/**
 * Login controller
 */
async function login(req, res) {
    try {
        const { email, password } = req.body;

        // Validate input
        if (!email || !password) {
            return res.status(400).json({ error: 'Email and password are required' });
        }

        // Find user
        const user = await User.findOne({ email: email.toLowerCase() });
        if (!user) {
            return res.status(401).json({ error: 'Invalid email or password' });
        }
if (user.isBlocked) {
    return res.status(403).json({ error: 'Account has been suspended. Please contact support.' });
}
        // Check password
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(401).json({ error: 'Invalid email or password' });
        }

        // Generate JWT token
        const token = jwt.sign(
            { userId: user._id, accountType: user.accountType },
            process.env.JWT_SECRET,
            { expiresIn: '7d' }
        );

        // Return user data
        const userResponse = {
            id: user._id,
            email: user.email,
            accountType: user.accountType,
            fullName: user.fullName,
            university: user.university,
            major: user.major,
            graduationYear: user.graduationYear,
            phone: user.phone,
            aboutYou: user.aboutYou,
            companyName: user.companyName,
            businessType: user.businessType,
            industryType: user.industryType,
            companySize: user.companySize,
            website: user.website,
            location: user.location,
            contactPerson: user.contactPerson,
            description: user.description,
            quizCompleted: user.quizCompleted,
            recommendedTrack: user.recommendedTrack,
            lastInterviewScore: user.lastInterviewScore
        };

        res.json({
            message: 'Login successful',
            token,
            user: userResponse
        });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ error: 'Login failed' });
    }
}

/**
 * Get current user
 */
async function getMe(req, res) {
    try {
        const user = await User.findById(req.userId)
            .select('-password')
            .populate('recommendedTrack');

        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        res.json({ 
            user: {
                id: user._id,
                email: user.email,
                accountType: user.accountType,
                fullName: user.fullName,
                university: user.university,
                major: user.major,
                graduationYear: user.graduationYear,
                phone: user.phone,
                aboutYou: user.aboutYou,
                companyName: user.companyName,
                businessType: user.businessType,
                industryType: user.industryType,
                companySize: user.companySize,
                website: user.website,
                location: user.location,
                contactPerson: user.contactPerson,
                description: user.description,
                quizCompleted: user.quizCompleted,
                recommendedTrack: user.recommendedTrack,
                lastInterviewScore: user.lastInterviewScore,
                isOnWorkHub: user.isOnWorkHub,
                workHubUploadedAt: user.workHubUploadedAt
            }
        });
    } catch (error) {
        console.error('Get user error:', error);
        res.status(500).json({ error: 'Failed to get user data' });
    }
}

/**
 * Logout (client-side token deletion, server just confirms)
 */
async function logout(req, res) {
    res.json({ message: 'Logged out successfully' });
}

module.exports = {
    signup,
    login,
    logout,
    getMe
};
