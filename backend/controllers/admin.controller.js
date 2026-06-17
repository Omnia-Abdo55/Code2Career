const User              = require('../models/User');
const CV                = require('../models/CV');
const Track             = require('../models/Track');
const InterviewSession  = require('../models/InterviewSession');
const CompanyHire       = require('../models/CompanyHire');
const CompanyPreferences = require('../models/CompanyPreferences');
const Admin             = require('../models/Admin');
const jwt               = require('jsonwebtoken');

// ── 1. Login ─────────────────────────────────────────────────────────
async function adminLogin(req, res) {
    try {
        const { email, password } = req.body;
        if (!email || !password)
            return res.status(400).json({ error: 'Email and password required' });

        const admin = await Admin.findOne({ email });
        if (!admin || !admin.isActive)
            return res.status(401).json({ error: 'Invalid credentials' });

        const match = await admin.comparePassword(password);
        if (!match)
            return res.status(401).json({ error: 'Invalid credentials' });

        admin.lastLogin = new Date();
        await admin.save();

        const token = jwt.sign(
            { adminId: admin._id, role: admin.role },
            process.env.JWT_SECRET,
            { expiresIn: '24h' }
        );

        res.json({
            token,
            admin: {
                id:    admin._id,
                name:  admin.name,
                email: admin.email,
                role:  admin.role
            }
        });
    } catch (err) {
        console.error('Admin login error:', err);
        res.status(500).json({ error: 'Login failed' });
    }
}

// ── 2. Dashboard Stats ────────────────────────────────────────────────
async function getDashboardStats(req, res) {
    try {
        const [
            totalStudents,
            totalCompanies,
            totalTracks,
            totalInterviews,
            completedInterviews,
            totalHires,
            studentsOnWorkHub,
            quizCompletedCount,
            recentStudents,
            recentCompanies
        ] = await Promise.all([
            User.countDocuments({ accountType: 'student' }),
            User.countDocuments({ accountType: 'company' }),
            Track.countDocuments(),
            InterviewSession.countDocuments(),
            InterviewSession.countDocuments({ status: 'completed' }),
            CompanyHire.countDocuments(),
            User.countDocuments({ accountType: 'student', isOnWorkHub: true }),
            User.countDocuments({ accountType: 'student', quizCompleted: true }),
            User.find({ accountType: 'student' })
                .sort({ createdAt: -1 })
                .limit(5)
                .select('fullName email university createdAt quizCompleted recommendedTrack')
                .populate('recommendedTrack', 'name color icon'),
            User.find({ accountType: 'company' })
                .sort({ createdAt: -1 })
                .limit(5)
                .select('companyName email industryType createdAt')
        ]);

        // متوسط درجة الانترفيو
        const scoreAgg = await InterviewSession.aggregate([
            { $match: { status: 'completed', finalScore: { $ne: null } } },
            { $group: { _id: null, avg: { $avg: '$finalScore' } } }
        ]);
        const avgInterviewScore = scoreAgg[0]?.avg
            ? Math.round(scoreAgg[0].avg)
            : null;

        // توزيع الطلاب على الـ tracks
        const trackDistribution = await User.aggregate([
            { $match: { accountType: 'student', recommendedTrack: { $ne: null } } },
            { $group: { _id: '$recommendedTrack', count: { $sum: 1 } } },
            {
                $lookup: {
                    from: 'tracks',
                    localField: '_id',
                    foreignField: '_id',
                    as: 'track'
                }
            },
            { $unwind: '$track' },
            { $project: { trackName: '$track.name', count: 1 } },
            { $sort: { count: -1 } }
        ]);

        // تسجيلات آخر 6 شهور
        const sixMonthsAgo = new Date();
        sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
        const registrationTrend = await User.aggregate([
            { $match: { createdAt: { $gte: sixMonthsAgo } } },
            {
                $group: {
                    _id: {
                        month: { $month: '$createdAt' },
                        year:  { $year:  '$createdAt' },
                        type:  '$accountType'
                    },
                    count: { $sum: 1 }
                }
            },
            { $sort: { '_id.year': 1, '_id.month': 1 } }
        ]);

        res.json({
            stats: {
                totalStudents,
                totalCompanies,
                totalTracks,
                totalInterviews,
                completedInterviews,
                totalHires,
                studentsOnWorkHub,
                quizCompletedCount,
                avgInterviewScore,
                quizCompletionRate: totalStudents > 0
                    ? Math.round((quizCompletedCount / totalStudents) * 100)
                    : 0,
                workHubParticipationRate: totalStudents > 0
                    ? Math.round((studentsOnWorkHub / totalStudents) * 100)
                    : 0
            },
            recentStudents,
            recentCompanies,
            trackDistribution,
            registrationTrend
        });
    } catch (err) {
        console.error('Dashboard stats error:', err.message, err.stack);
        res.status(500).json({ error: 'Failed to get dashboard stats', detail: err.message });
    }
}

// ── 3. Students ───────────────────────────────────────────────────────
async function getStudents(req, res) {
    try {
        const {
            page = 1, limit = 20,
            search, track, quizCompleted, onWorkHub,
            sortBy = 'createdAt', sortOrder = 'desc'
        } = req.query;

        const filter = { accountType: 'student' };

        if (search) {
            filter.$or = [
                { fullName:   { $regex: search, $options: 'i' } },
                { email:      { $regex: search, $options: 'i' } },
                { university: { $regex: search, $options: 'i' } }
            ];
        }
        if (quizCompleted !== undefined)
            filter.quizCompleted = quizCompleted === 'true';
        if (onWorkHub !== undefined)
            filter.isOnWorkHub = onWorkHub === 'true';
        if (track) {
            const trackDoc = await Track.findOne({ name: { $regex: track, $options: 'i' } });
            if (trackDoc) filter.recommendedTrack = trackDoc._id;
        }

        const skip = (parseInt(page) - 1) * parseInt(limit);
        const sort = { [sortBy]: sortOrder === 'desc' ? -1 : 1 };

        const [students, total] = await Promise.all([
            User.find(filter)
                .select('-password')
                .populate('recommendedTrack', 'name slug color icon')
                .sort(sort)
                .skip(skip)
                .limit(parseInt(limit)),
            User.countDocuments(filter)
        ]);

        // ملخص CV لكل طالب
        const studentIds = students.map(s => s._id);
        const cvs = await CV.find({ user: { $in: studentIds } }).select('user skills experiences projects');
        const cvMap = {};
        cvs.forEach(cv => { cvMap[cv.user.toString()] = cv; });

        const studentsWithCV = students.map(s => {
            const cv = cvMap[s._id.toString()];
            return {
                ...s.toObject(),
                cvSummary: cv ? {
                    skillsCount:      cv.skills?.length || 0,
                    experiencesCount: cv.experiences?.length || 0,
                    projectsCount:    cv.projects?.length || 0,
                    topSkills:        cv.skills?.slice(0, 5) || []
                } : null
            };
        });

        res.json({
            students: studentsWithCV,
            pagination: {
                total,
                page:  parseInt(page),
                pages: Math.ceil(total / parseInt(limit)),
                limit: parseInt(limit)
            }
        });
    } catch (err) {
        console.error('Get students error:', err);
        res.status(500).json({ error: 'Failed to get students' });
    }
}

// ── 4. Companies ──────────────────────────────────────────────────────
async function getCompanies(req, res) {
    try {
        const {
            page = 1, limit = 20,
            search, industry,
            sortBy = 'createdAt', sortOrder = 'desc'
        } = req.query;

        const filter = { accountType: 'company' };

        if (search) {
            filter.$or = [
                { companyName:  { $regex: search, $options: 'i' } },
                { email:        { $regex: search, $options: 'i' } },
                { industryType: { $regex: search, $options: 'i' } }
            ];
        }
        if (industry) filter.industryType = { $regex: industry, $options: 'i' };

        const skip = (parseInt(page) - 1) * parseInt(limit);
        const sort = { [sortBy]: sortOrder === 'desc' ? -1 : 1 };

        const [companies, total] = await Promise.all([
            User.find(filter).select('-password').sort(sort).skip(skip).limit(parseInt(limit)),
            User.countDocuments(filter)
        ]);

        // عدد الـ hires لكل شركة
        const companyIds = companies.map(c => c._id);
        const hireCounts = await CompanyHire.aggregate([
            { $match: { companyId: { $in: companyIds } } },
            { $group: { _id: '$companyId', count: { $sum: 1 } } }
        ]);
        const hireMap = {};
        hireCounts.forEach(h => { hireMap[h._id.toString()] = h.count; });

        const companiesWithHires = companies.map(c => ({
            ...c.toObject(),
            hiresCount: hireMap[c._id.toString()] || 0
        }));

        res.json({
            companies: companiesWithHires,
            pagination: {
                total,
                page:  parseInt(page),
                pages: Math.ceil(total / parseInt(limit)),
                limit: parseInt(limit)
            }
        });
    } catch (err) {
        console.error('Get companies error:', err);
        res.status(500).json({ error: 'Failed to get companies' });
    }
}

// ── 5. Tracks Overview ────────────────────────────────────────────────
async function getTracksOverview(req, res) {
    try {
        const tracks = await Track.find().sort({ order: 1 });

        const trackStats = await Promise.all(tracks.map(async (track) => {
            const [studentCount, interviewAgg] = await Promise.all([
                User.countDocuments({ accountType: 'student', recommendedTrack: track._id }),
                InterviewSession.aggregate([
                    { $match: { track: track.name, status: 'completed' } },
                    {
                        $group: {
                            _id:      null,
                            avgScore: { $avg: '$finalScore' },
                            count:    { $sum: 1 }
                        }
                    }
                ])
            ]);

            return {
                ...track.toObject(),
                studentCount,
                interviewCount:    interviewAgg[0]?.count || 0,
                avgInterviewScore: interviewAgg[0]?.avgScore
                    ? Math.round(interviewAgg[0].avgScore)
                    : null
            };
        }));

        res.json({ tracks: trackStats });
    } catch (err) {
        console.error('Get tracks overview error:', err);
        res.status(500).json({ error: 'Failed to get tracks overview' });
    }
}

// ── 6. Interview Analytics ────────────────────────────────────────────
async function getInterviewAnalytics(req, res) {
    try {
        const { page = 1, limit = 20, track, status } = req.query;

        const filter = {};
        if (track)  filter.track  = { $regex: track, $options: 'i' };
        if (status) filter.status = status;

        const skip = (parseInt(page) - 1) * parseInt(limit);

        const [sessions, total, scoreByTrack] = await Promise.all([
            InterviewSession.find(filter)
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(parseInt(limit))
               .populate({ path: 'userId', select: 'fullName email university', strictPopulate: false }),
            InterviewSession.countDocuments(filter),
            InterviewSession.aggregate([
                { $match: { status: 'completed', finalScore: { $ne: null } } },
                {
                    $group: {
                        _id:      '$track',
                        avgScore: { $avg: '$finalScore' },
                        count:    { $sum: 1 },
                        minScore: { $min: '$finalScore' },
                        maxScore: { $max: '$finalScore' }
                    }
                },
                { $sort: { avgScore: -1 } }
            ])
        ]);

        res.json({
            sessions,
            scoreByTrack,
            pagination: {
                total,
                page:  parseInt(page),
                pages: Math.ceil(total / parseInt(limit)),
                limit: parseInt(limit)
            }
        });
    } catch (err) {
        console.error('Get interview analytics error:', err);
        res.status(500).json({ error: 'Failed to get interview analytics' });
    }
}

// ── 7. WorkHub Overview ───────────────────────────────────────────────
async function getWorkHubOverview(req, res) {
    try {
        const { page = 1, limit = 20, search, track } = req.query;

        const filter = { accountType: 'student', isOnWorkHub: true };

        if (search) {
            filter.$or = [
                { fullName:   { $regex: search, $options: 'i' } },
                { university: { $regex: search, $options: 'i' } }
            ];
        }
        if (track) {
            const trackDoc = await Track.findOne({ name: { $regex: track, $options: 'i' } });
            if (trackDoc) filter.recommendedTrack = trackDoc._id;
        }

        const skip = (parseInt(page) - 1) * parseInt(limit);

        const [students, total] = await Promise.all([
            User.find(filter)
                .select('fullName email university graduationYear recommendedTrack workHubUploadedAt lastInterviewScore')
                .populate('recommendedTrack', 'name color')
                .sort({ workHubUploadedAt: -1 })
                .skip(skip)
                .limit(parseInt(limit)),
            User.countDocuments(filter)
        ]);

        const studentIds = students.map(s => s._id);
        const cvs = await CV.find({ user: { $in: studentIds } }).select('user skills projects');
        const cvMap = {};
        cvs.forEach(cv => { cvMap[cv.user.toString()] = cv; });

        const result = students.map(s => ({
            ...s.toObject(),
            skills:        cvMap[s._id.toString()]?.skills || [],
            projectsCount: cvMap[s._id.toString()]?.projects?.length || 0
        }));

        res.json({
            students: result,
            pagination: {
                total,
                page:  parseInt(page),
                pages: Math.ceil(total / parseInt(limit)),
                limit: parseInt(limit)
            }
        });
    } catch (err) {
        console.error('Get WorkHub overview error:', err);
        res.status(500).json({ error: 'Failed to get WorkHub overview' });
    }
}

// ── 8. Block / Unblock / Delete ───────────────────────────────────────
async function updateUserStatus(req, res) {
    try {
        const { userId } = req.params;
        const { action }  = req.body;

        if (!['block', 'unblock', 'delete'].includes(action))
            return res.status(400).json({ error: 'Invalid action' });

        if (action === 'delete') {
            await User.findByIdAndDelete(userId);
            return res.json({ message: 'User deleted successfully' });
        }

        const user = await User.findByIdAndUpdate(
            userId,
            { isBlocked: action === 'block' },
            { new: true }
        ).select('-password');

        if (!user) return res.status(404).json({ error: 'User not found' });

        res.json({ message: `User ${action}ed successfully`, user });
    } catch (err) {
        console.error('Update user status error:', err);
        res.status(500).json({ error: 'Failed to update user status' });
    }
}

// ── 9. Recommendation Analytics ───────────────────────────────────────
async function getRecommendationAnalytics(req, res) {
    try {
        const totalRecommendedStudents = await User.countDocuments({
            accountType:      'student',
            recommendedTrack: { $ne: null }
        });

        // توزيع الطلاب على التراكات
        const trackDistribution = await User.aggregate([
            { $match: { accountType: 'student', recommendedTrack: { $ne: null } } },
            { $group: { _id: '$recommendedTrack', count: { $sum: 1 } } },
            {
                $lookup: {
                    from:         'tracks',
                    localField:   '_id',
                    foreignField: '_id',
                    as:           'track'
                }
            },
            { $unwind: '$track' },
            { $project: { trackName: '$track.name', count: 1 } },
            { $sort: { count: -1 } }
        ]);

        // أكثر الشركات لديها preferences
        const companiesWithPrefs = await CompanyPreferences.countDocuments();

        // أكثر الـ skills المطلوبة من الشركات
        const topRequestedSkills = await CompanyPreferences.aggregate([
            { $unwind: '$preferredSkills' },
            { $group: { _id: '$preferredSkills', count: { $sum: 1 } } },
            { $sort: { count: -1 } },
            { $limit: 10 }
        ]);

        // أكثر الـ tracks مطلوبة من الشركات
        const topRequestedTracks = await CompanyPreferences.aggregate([
            { $unwind: '$preferredTracks' },
            { $group: { _id: '$preferredTracks', count: { $sum: 1 } } },
            { $sort: { count: -1 } }
        ]);

        res.json({
            totalRecommendedStudents,
            trackDistribution,
            companiesWithPrefs,
            topRequestedSkills: topRequestedSkills.map(s => ({ skill: s._id, count: s.count })),
            topRequestedTracks: topRequestedTracks.map(t => ({ track: t._id, count: t.count }))
        });
    } catch (err) {
        console.error('Recommendation analytics error:', err);
        res.status(500).json({ error: 'Failed to get recommendation analytics' });
    }
}

// ── 10. CV Analytics ──────────────────────────────────────────────────
async function getCVAnalytics(req, res) {
    try {
        const totalCVs = await CV.countDocuments();
        const cvs      = await CV.find().select('skills projects experiences');

        let totalSkills   = 0;
        let totalProjects = 0;
        const skillsMap   = {};

        cvs.forEach(cv => {
            totalSkills   += cv.skills?.length   || 0;
            totalProjects += cv.projects?.length  || 0;

            cv.skills?.forEach(skill => {
                skillsMap[skill] = (skillsMap[skill] || 0) + 1;
            });
        });

        const topSkills = Object.entries(skillsMap)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 10)
            .map(([skill, count]) => ({ skill, count }));

        res.json({
            totalCVs,
            avgSkills:    totalCVs > 0 ? Number((totalSkills   / totalCVs).toFixed(1)) : 0,
            avgProjects:  totalCVs > 0 ? Number((totalProjects / totalCVs).toFixed(1)) : 0,
            topSkills
        });
    } catch (err) {
        console.error('CV analytics error:', err);
        res.status(500).json({ error: 'Failed to get CV analytics' });
    }
}

// ── Hiring Analytics ──────────────────────────────────
async function getHiringAnalytics(req, res) {
    try {
        const [
            totalHires,
            hiresPerTrack,
            topCompanies
        ] = await Promise.all([
            CompanyHire.countDocuments(),
            CompanyHire.aggregate([
                { $group: { _id: '$track', count: { $sum: 1 } } },
                { $sort: { count: -1 } },
                { $limit: 10 }
            ]),
            CompanyHire.aggregate([
                { $group: { _id: '$companyId', count: { $sum: 1 } } },
                { $sort: { count: -1 } },
                { $limit: 5 },
                {
                    $lookup: {
                        from: 'users',
                        localField: '_id',
                        foreignField: '_id',
                        as: 'company'
                    }
                },
                { $unwind: '$company' },
                {
                    $project: {
                        companyName: '$company.companyName',
                        count: 1
                    }
                }
            ])
        ]);

        res.json({ totalHires, hiresPerTrack, topCompanies });
    } catch (err) {
        console.error('Hiring analytics error:', err);
        res.status(500).json({ error: 'Failed to get hiring analytics' });
    }
}


// ── Recommendation Analytics ──────────────────────────
async function getRecommendationAnalytics(req, res) {
    try {
        const CompanyPreferences = require('../models/CompanyPreferences');

        const [
            totalPrefs,
            topPreferredSkills,
            topPreferredTracks
        ] = await Promise.all([
            CompanyPreferences.countDocuments(),
            CompanyPreferences.aggregate([
                { $unwind: '$preferredSkills' },
                { $group: { _id: '$preferredSkills', count: { $sum: 1 } } },
                { $sort: { count: -1 } },
                { $limit: 10 }
            ]),
            CompanyPreferences.aggregate([
                { $unwind: '$preferredTracks' },
                { $group: { _id: '$preferredTracks', count: { $sum: 1 } } },
                { $sort: { count: -1 } },
                { $limit: 10 }
            ])
        ]);

        res.json({ totalPrefs, topPreferredSkills, topPreferredTracks });
    } catch (err) {
        console.error('Recommendation analytics error:', err);
        res.status(500).json({ error: 'Failed to get recommendation analytics' });
    }
}



// ── Exports ───────────────────────────────────────────────────────────
async function getQuizFeedback(req, res) {
    try {
        const QuizFeedback = require('../models/QuizFeedback');
        const User = require('../models/User');
        const Track = require('../models/Track');

        const feedbacks = await QuizFeedback.find()
            .populate('user', 'fullName email')
            .populate({
                path: 'quiz',
                select: 'scores recommendedTrack',
                populate: { path: 'recommendedTrack', select: 'name' }
            })
            .sort({ createdAt: -1 })
            .lean();

        const total = feedbacks.length;
        let totalQr = 0, totalTa = 0;
        const trackRatings = {};

        feedbacks.forEach(fb => {
            totalQr += fb.questionRelevance;
            totalTa += fb.trackAccuracy;
            const trackName = fb.quiz?.recommendedTrack?.name || 'Unknown';
            if (!trackRatings[trackName]) {
                trackRatings[trackName] = { count: 0, qrSum: 0, taSum: 0 };
            }
            trackRatings[trackName].count++;
            trackRatings[trackName].qrSum += fb.questionRelevance;
            trackRatings[trackName].taSum += fb.trackAccuracy;
        });

        const avgQuestionRelevance = total ? (totalQr / total).toFixed(1) : 0;
        const avgTrackAccuracy = total ? (totalTa / total).toFixed(1) : 0;

        const trackBreakdown = Object.entries(trackRatings).map(([name, data]) => ({
            track: name,
            count: data.count,
            avgQuestionRelevance: (data.qrSum / data.count).toFixed(1),
            avgTrackAccuracy: (data.taSum / data.count).toFixed(1)
        }));

        res.json({
            total,
            avgQuestionRelevance,
            avgTrackAccuracy,
            trackBreakdown,
            feedbacks: feedbacks.map(fb => ({
                _id: fb._id,
                userName: fb.user?.fullName || 'Unknown',
                userEmail: fb.user?.email || '',
                track: fb.quiz?.recommendedTrack?.name || 'Unknown',
                questionRelevance: fb.questionRelevance,
                trackAccuracy: fb.trackAccuracy,
                comment: fb.comment || '',
                createdAt: fb.createdAt
            }))
        });
    } catch (err) {
        console.error('Get quiz feedback error:', err);
        res.status(500).json({ error: 'Failed to get quiz feedback' });
    }
}

module.exports = {
    adminLogin,
    getDashboardStats,
    getStudents,
    getCompanies,
    getTracksOverview,
    getInterviewAnalytics,
    getWorkHubOverview,
    updateUserStatus,
    getCVAnalytics,        
    getHiringAnalytics,  
    getRecommendationAnalytics,
    getQuizFeedback
};