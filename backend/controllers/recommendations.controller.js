const User = require('../models/User');
const CompanyHire = require('../models/CompanyHire');
const CompanyPreferences = require('../models/CompanyPreferences');
const CV = require('../models/CV');

// Skill synonym map for fuzzy matching
const SKILL_SYNONYMS = {
    'javascript': ['js', 'ecmascript', 'es6'],
    'typescript': ['ts'],
    'python': ['py', 'python3'],
    'react': ['reactjs', 'react.js', 'react js'],
    'node': ['nodejs', 'node.js', 'node js'],
    'nextjs': ['next.js', 'next js'],
    'express': ['expressjs', 'express.js'],
    'mongodb': ['mongo', 'mongo db'],
    'sql': ['mysql', 'postgresql', 'postgres', 'database'],
    'docker': ['docker'],
    'kubernetes': ['k8s', 'kube'],
    'aws': ['amazon web services', 'ec2', 's3', 'lambda'],
    'git': ['github', 'gitlab', 'version control'],
    'html': ['html5'],
    'css': ['css3', 'scss', 'sass'],
    'java': ['java'],
    'c#': ['csharp', 'c sharp'],
    '.net': ['dotnet', 'asp.net'],
    'flutter': ['flutter', 'dart'],
    'react native': ['reactnative', 'rn']
};

// Normalize a skill name for fuzzy comparison
function normalizeSkill(skill) {
    const lower = skill.toLowerCase().trim().replace(/[^a-z0-9#.+]/g, '');
    // Check synonyms
    for (const [canonical, aliases] of Object.entries(SKILL_SYNONYMS)) {
        if (lower === canonical || aliases.includes(lower) || aliases.some(a => a.includes(lower) || lower.includes(a))) {
            return canonical;
        }
    }
    return lower;
}

// Utility: Jaccard similarity between two arrays
function jaccardSimilarity(arr1, arr2) {
    if (!arr1 || arr1.length === 0 || !arr2 || arr2.length === 0) return 0;
    const set1 = new Set(arr1.map(s => normalizeSkill(s)));
    const set2 = new Set(arr2.map(s => normalizeSkill(s)));
    const intersection = [...set1].filter(s => set2.has(s)).length;
    const union = new Set([...set1, ...set2]).size;
    return union === 0 ? 0 : intersection / union;
}

async function getRecommendations(req, res) {
    try {
        const limit = Math.min(parseInt(req.query.limit) || 6, 20);
        const companyId = req.userId;

        const prefs = await CompanyPreferences.findOne({ companyId });
        if (!prefs) {
            return res.json({ recommendations: [], message: 'set_preferences' });
        }

        const preferredSkills = prefs.preferredSkills || [];
        const preferredTracks = prefs.preferredTracks || [];

        if (preferredSkills.length === 0 && preferredTracks.length === 0) {
            return res.json({ recommendations: [], message: 'set_preferences' });
        }

        const ownHires = await CompanyHire.find({ companyId });
        const hiredCandidateIds = new Set(ownHires.map(h => h.candidateId.toString()));

        const ownHireProfiles = await Promise.all(ownHires.map(async (hire) => {
            const candidate = await User.findById(hire.candidateId).populate('recommendedTrack');
            const cv = await CV.findOne({ user: hire.candidateId });
            return {
                track: candidate.recommendedTrack ? candidate.recommendedTrack.toString() : null,
                skills: cv ? cv.skills : []
            };
        }));

       const candidates = await User.find({
    accountType: 'student',
    isOnWorkHub: true,
    _id: { $nin: [...hiredCandidateIds] }
}).populate('recommendedTrack', 'name slug color icon');

        const candidateIds = candidates.map(c => c._id.toString());
        const cvs = await CV.find({ user: { $in: candidateIds } });
        const cvMap = {};
        cvs.forEach(cv => { cvMap[cv.user.toString()] = cv; });

        const allOtherHires = await CompanyHire.find({ companyId: { $ne: companyId } });

        const allOtherPrefs = await CompanyPreferences.find({ companyId: { $ne: companyId } });
        const similarCompanies = allOtherPrefs.filter(other => {
            const myTrackSet = new Set(preferredTracks.map(t => t.toLowerCase()));
            const hasTrackOverlap = other.preferredTracks?.some(t => myTrackSet.has(t.toLowerCase()));
            const hasSkillOverlap = other.preferredSkills?.some(s => preferredSkills.map(ps => ps.toLowerCase()).includes(s.toLowerCase()));
            return hasTrackOverlap || hasSkillOverlap;
        });
        const similarCompanyIds = new Set(similarCompanies.map(p => p.companyId.toString()));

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
                // Group similar hires by company
                const similarHiresByCompany = {};
                similarHires.forEach(h => {
                    if (!similarHiresByCompany[h.companyId.toString()]) {
                        similarHiresByCompany[h.companyId.toString()] = [];
                    }
                    similarHiresByCompany[h.companyId.toString()].push(h);
                });

                // Count companies that hired someone matching this candidate
                let companiesWithMatchingHire = 0;
                Object.values(similarHiresByCompany).forEach(companyHires => {
                    const hasMatch = companyHires.some(h => {
                        const snapshot = h.candidateSnapshot;
                        if (!snapshot) return false;
                        const trackMatch = candidateTrack && snapshot.recommendedTrack === candidateTrack;
                        const skillSim = jaccardSimilarity(candidateSkills, snapshot.skills || []);
                        return trackMatch || skillSim > 0.3;
                    });
                    if (hasMatch) companiesWithMatchingHire++;
                });

                const numSimilarCompanies = similarCompanyIds.size;
                signal2 = numSimilarCompanies > 0 ? companiesWithMatchingHire / numSimilarCompanies : 0;
            }

            // Signal 3: Skills match
            let signal3 = jaccardSimilarity(candidateSkills, preferredSkills);

            // Dynamic weighting when some signals are 0
            let weight1 = 0.33, weight2 = 0.33, weight3 = 0.33;
            // When 2 signals are 0 → remaining 1 gets 1.0
            if (signal1 === 0 && signal2 === 0) { weight3 = 1.0; weight1 = 0; weight2 = 0; }
            else if (signal1 === 0 && signal3 === 0) { weight2 = 1.0; weight1 = 0; weight3 = 0; }
            else if (signal2 === 0 && signal3 === 0) { weight1 = 1.0; weight2 = 0; weight3 = 0; }
            // When 1 signal is 0 → remaining 2 get 0.5 each
            else if (signal1 === 0) { weight2 = 0.5; weight3 = 0.5; weight1 = 0; }
            else if (signal2 === 0) { weight1 = 0.5; weight3 = 0.5; weight2 = 0; }
            else if (signal3 === 0) { weight1 = 0.5; weight2 = 0.5; weight3 = 0; }

            let matchScore = parseFloat(((weight1 * signal1 + weight2 * signal2 + weight3 * signal3)).toFixed(2));

            // Cap at 0.75 when only 1 signal contributes (prevents inflated single-signal scores)
            const contributedSignals = [signal1, signal2, signal3].filter(s => s > 0).length;
            if (contributedSignals === 1 && matchScore > 0.75) {
                matchScore = 0.75;
            }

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

        scored.sort((a, b) => b.matchScore - a.matchScore);

const recommendations = scored.slice(0, limit).map(r => {
    const c = r.candidate;
    return {
        candidate: {
            _id: c._id,
            fullName: c.fullName,
            email: c.email,
            university: c.university,
            major: c.major,
            graduationYear: c.graduationYear,
            phone: c.phone,
            quizCompleted: c.quizCompleted,
            isOnWorkHub: c.isOnWorkHub,
            aboutYou: c.aboutYou,
            recommendedTrack: c.recommendedTrack ? {
                _id: c.recommendedTrack._id,
                name: c.recommendedTrack.name,
                slug: c.recommendedTrack.slug,
                color: c.recommendedTrack.color,
                icon: c.recommendedTrack.icon
            } : null
        },
        matchScore: r.matchScore,
        signals: r.signals,
        signalLabels: [
            r.signals.yourHires > 0 ? 'Based on your hire history' : null,
            r.signals.similarCompanies > 0 ? 'Companies like yours hired this person' : null,
            r.signals.skillsMatch > 0 ? 'Matches your preferred skills' : null
        ].filter(Boolean)
    };
});

        res.json({ recommendations });
    } catch (error) {
        console.error('Get recommendations error:', error);
        res.status(500).json({ error: 'Failed to get recommendations' });
    }
}

module.exports = { getRecommendations };