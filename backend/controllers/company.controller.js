const User = require('../models/User');
const Track = require('../models/Track');
const InterestQuiz = require('../models/InterestQuiz');
const CompanyHire = require('../models/CompanyHire');
const CompanyPreferences = require('../models/CompanyPreferences');
const CV = require('../models/CV');
const Notification = require('../models/Notification');

// Get all students who uploaded to WorkHub
async function getCandidates(req, res) {
    try {
        const { track, year, search, rating, page = 1, limit = 6 } = req.query;

        // Build filter
        let filter = {
            accountType: 'student',
            isOnWorkHub: true
        };

        if (year) filter.graduationYear = parseInt(year);

        if (track) {
            const trackDoc = await Track.findOne({
                $or: [
                    { name: { $regex: new RegExp(track, 'i') } },
                    { slug: { $regex: new RegExp(track, 'i') } }
                ]
            });
            if (trackDoc) {
                filter.recommendedTrack = trackDoc._id;
            } else {
                return res.json({ count: 0, candidates: [], total: 0, page: 1, pages: 0 });
            }
        }

        if (search) {
            filter.$or = [
                { fullName: { $regex: search, $options: 'i' } },
                { university: { $regex: search, $options: 'i' } },
                { major: { $regex: search, $options: 'i' } }
            ];

            // Also search by skill via CVs
            const skillMatchUsers = await CV.find({
                skills: { $regex: search, $options: 'i' }
            }).distinct('user');

            if (skillMatchUsers.length > 0) {
                filter.$or.push({ _id: { $in: skillMatchUsers } });
            }
        }

        if (rating) {
            const r = parseInt(rating);
            if (r >= 1 && r <= 5) {
                const ranges = { 1: [0, 20], 2: [20, 40], 3: [40, 60], 4: [60, 80], 5: [80, 101] };
                const [min, max] = ranges[r];
                filter.lastInterviewScore = { $gte: min, $lt: max };
            }
        }

        const pageNum = Math.max(1, parseInt(page));
        const limitNum = Math.min(50, Math.max(1, parseInt(limit)));
        const skip = (pageNum - 1) * limitNum;

        const total = await User.countDocuments(filter);

        const candidates = await User.find(filter)
            .select('-password -aboutYou')
            .populate('recommendedTrack')
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limitNum);

        // Fetch CV data for each candidate
        const userIds = candidates.map(u => u._id);
        const cvs = await CV.find({ user: { $in: userIds } });
        const cvMap = {};
        cvs.forEach(cv => { cvMap[cv.user.toString()] = cv; });

        const candidatesWithCV = candidates.map(user => {
            const cv = cvMap[user._id.toString()];
            const scoreToStars = (s) => {
                if (s == null) return 0;
                if (s >= 80) return 5;
                if (s >= 60) return 4;
                if (s >= 40) return 3;
                if (s >= 20) return 2;
                return 1;
            };
            return {
                _id: user._id,
                fullName: user.fullName,
                email: user.email,
                university: user.university,
                major: user.major,
                graduationYear: user.graduationYear,
                recommendedTrack: user.recommendedTrack,
                quizCompleted: user.quizCompleted,
                isOnWorkHub: user.isOnWorkHub,
                lastInterviewScore: user.lastInterviewScore,
                rating: scoreToStars(user.lastInterviewScore) || (user.quizCompleted ? 1 : 0),
                cv: cv ? {
                    summary: cv.summary,
                    skills: cv.skills,
                    education: cv.education,
                    experiences: cv.experiences
                } : null
            };
        });

        res.json({
            count: candidatesWithCV.length,
            total,
            page: pageNum,
            pages: Math.ceil(total / limitNum),
            candidates: candidatesWithCV
        });
    } catch (error) {
        console.error('Get candidates error:', error);
        res.status(500).json({ error: 'Failed to get candidates' });
    }
}

// Get single candidate full detail (including contact info)
async function getCandidateDetail(req, res) {
    try {
        const { id } = req.params;

        const user = await User.findOne({ _id: id, accountType: 'student', isOnWorkHub: true })
            .select('-password')
            .populate('recommendedTrack');

        if (!user) {
            return res.status(404).json({ error: 'Candidate not found' });
        }

        const cv = await CV.findOne({ user: id });

        const candidate = {
            _id: user._id,
            fullName: user.fullName,
            email: user.email,
            phone: user.phone,
            university: user.university,
            major: user.major,
            graduationYear: user.graduationYear,
            aboutYou: user.aboutYou,
            recommendedTrack: user.recommendedTrack,
            quizCompleted: user.quizCompleted,
            isOnWorkHub: user.isOnWorkHub,
            lastInterviewScore: user.lastInterviewScore,
            interviewHistory: user.interviewHistory || [],
            cv: cv ? {
                summary: cv.summary,
                skills: cv.skills,
                education: cv.education,
                experiences: cv.experiences,
                projects: cv.projects
            } : null
        };

        res.json({ candidate });
    } catch (error) {
        console.error('Get candidate detail error:', error);
        res.status(500).json({ error: 'Failed to get candidate details' });
    }
}

// Get company profile
async function getCompanyProfile(req, res) {
    try {
        const company = await User.findById(req.userId)
            .select('-password');

        if (!company) {
            return res.status(404).json({ error: 'Company not found' });
        }

        res.json({ profile: company });
    } catch (error) {
        console.error('Get company profile error:', error);
        res.status(500).json({ error: 'Failed to get company profile' });
    }
}

// Update company profile
async function updateCompanyProfile(req, res) {
    try {
        const allowedFields = [
            'companyName', 'phone', 'location',
            'industryType', 'companySize', 'website',
            'description', 'contactPerson', 'businessType'
        ];

        const updateData = {};
        allowedFields.forEach(field => {
            if (req.body[field] !== undefined) {
                updateData[field] = req.body[field];
            }
        });

        const updatedCompany = await User.findByIdAndUpdate(
            req.userId,
            updateData,
            { new: true }
        ).select('-password');

        res.json({
            message: 'Company profile updated successfully',
            profile: updatedCompany
        });
    } catch (error) {
        console.error('Update company profile error:', error);
        res.status(500).json({ error: 'Failed to update company profile' });
    }
}

// Hire candidate
async function hireCandidate(req, res) {
    try {
        const { candidateId } = req.body;
        if (!candidateId) return res.status(400).json({ error: 'candidateId is required' });

        const candidate = await User.findById(candidateId);
        if (!candidate || candidate.accountType !== 'student') {
            return res.status(404).json({ error: 'Candidate not found' });
        }

        const cv = await CV.findOne({ user: candidateId });
        const skills = cv ? cv.skills : [];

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

        const updatePrefs = { $addToSet: { preferredSkills: { $each: skills } } };
        if (candidate.recommendedTrack) {
            updatePrefs.$addToSet.preferredTracks = candidate.recommendedTrack.toString();
        }
        await CompanyPreferences.findOneAndUpdate(
            { companyId: req.userId },
            updatePrefs,
            { upsert: true, new: true }
        );

        const company = await User.findById(req.userId);
        await Notification.create({
            userId: candidateId,
            type: 'hire',
            title: 'You\'ve been hired!',
            message: `Great news! ${company.companyName || 'A company'} has hired you through Code to Career. Check your profile for details.`,
            fromUserId: req.userId
        });

        res.json({ hire, notified: true });
    } catch (error) {
        if (error.code === 11000) return res.status(409).json({ error: 'Candidate already hired' });
        console.error('Hire candidate error:', error);
        res.status(500).json({ error: 'Failed to hire candidate' });
    }
}

// Connect candidate
async function connectCandidate(req, res) {
    try {
        const { candidateId } = req.body;
        if (!candidateId) return res.status(400).json({ error: 'candidateId is required' });

        const candidate = await User.findById(candidateId);
        if (!candidate || candidate.accountType !== 'student') {
            return res.status(404).json({ error: 'Candidate not found' });
        }

        await User.findByIdAndUpdate(req.userId, { $addToSet: { connectedCandidates: candidateId } });

        // Create notification for the candidate
        try {
            const company = await User.findById(req.userId);
            await Notification.create({
                userId: candidateId,
                type: 'connection',
                title: 'New Connection',
                message: `Company "${company.companyName || 'A company'}" has connected with you. They now have access to your contact details.`,
                fromUserId: req.userId
            });
        } catch (notifErr) {
            console.error('Failed to create connection notification:', notifErr.message);
        }

        res.json({
            connected: true,
            phone: candidate.phone || null,
            email: candidate.email
        });
    } catch (error) {
        console.error('Connect candidate error:', error);
        res.status(500).json({ error: 'Failed to connect' });
    }
}

// Get preferences
async function getPreferences(req, res) {
    try {
        const prefs = await CompanyPreferences.findOne({ companyId: req.userId });
        if (!prefs) return res.json({ notSet: true });
        res.json({ preferences: prefs });
    } catch (error) {
        console.error('Get preferences error:', error);
        res.status(500).json({ error: 'Failed to get preferences' });
    }
}

// Set preferences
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

// Get company dashboard stats
async function getDashboardStats(req, res) {
    try {
        const totalCandidates = await User.countDocuments({ accountType: 'student', isOnWorkHub: true });
        const totalHires = await CompanyHire.countDocuments({ companyId: req.userId });
        const myHires = await CompanyHire.find({ companyId: req.userId }).distinct('candidateId');
        const hiredCount = myHires.length;
        const connectedCount = (await User.findById(req.userId))?.connectedCandidates?.length || 0;

        // Count candidates with interview scores
        const withScores = await User.countDocuments({
            accountType: 'student',
            isOnWorkHub: true,
            lastInterviewScore: { $exists: true, $ne: null }
        });

        res.json({
            stats: {
                totalCandidates,
                hiredCount,
                connectedCount,
                candidatesWithScores: withScores
            }
        });
    } catch (error) {
        console.error('Get dashboard stats error:', error);
        res.status(500).json({ error: 'Failed to get dashboard stats' });
    }
}

// Get hires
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

module.exports = {
    getCandidates,
    getCandidateDetail,
    getCompanyProfile,
    updateCompanyProfile,
    hireCandidate,
    connectCandidate,
    getPreferences,
    setPreferences,
    getHires,
    getDashboardStats
};