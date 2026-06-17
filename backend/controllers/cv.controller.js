const CV = require('../models/CV');
const User = require('../models/User');

// Get CV
async function getCV(req, res) {
    try {
        let cv = await CV.findOne({ user: req.userId });

        if (!cv) {
            // Return empty CV structure
            return res.json({
                cv: {
                    fullName: '',
                    email: '',
                    phone: '',
                    location: '',
                    summary: '',
                    skills: [],
                    experiences: [],
                    education: [],
                    projects: [],
                    template: 'modern'
                }
            });
        }

        res.json({ cv });
    } catch (error) {
        console.error('Get CV error:', error);
        res.status(500).json({ error: 'Failed to get CV' });
    }
}

// Save CV
async function saveCV(req, res) {
    try {
        const {
            fullName, email, phone, location,
            summary, skills, experiences,
            education, projects, template
        } = req.body;

        // Update or create CV
        const cv = await CV.findOneAndUpdate(
            { user: req.userId },
            {
                user: req.userId,
                fullName, email, phone, location,
                summary, skills, experiences,
                education, projects, template
            },
            {
                new: true,      // Return updated document
                upsert: true    // Create if doesn't exist
            }
        );

        res.json({
            message: 'CV saved successfully',
            cv
        });
    } catch (error) {
        console.error('Save CV error:', error);
        res.status(500).json({ error: 'Failed to save CV' });
    }
}

// Add project to portfolio
async function addProject(req, res) {
    try {
        const {
            title, description, imageUrl,
            liveUrl, githubUrl, technologies
        } = req.body;

        if (!title) {
            return res.status(400).json({
                error: 'Project title is required'
            });
        }

        let cv = await CV.findOne({ user: req.userId });

        if (!cv) {
            cv = new CV({ user: req.userId, projects: [] });
        }

        cv.projects.push({
            title, description, imageUrl,
            liveUrl, githubUrl, technologies
        });

        await cv.save();

        res.json({
            message: 'Project added successfully',
            projects: cv.projects
        });
    } catch (error) {
        console.error('Add project error:', error);
        res.status(500).json({ error: 'Failed to add project' });
    }
}

// Delete project
async function deleteProject(req, res) {
    try {
        const { projectId } = req.params;

        const cv = await CV.findOne({ user: req.userId });

        if (!cv) {
            return res.status(404).json({ error: 'CV not found' });
        }

        cv.projects = cv.projects.filter(
            p => p._id.toString() !== projectId
        );

        await cv.save();

        res.json({
            message: 'Project deleted successfully',
            projects: cv.projects
        });
    } catch (error) {
        console.error('Delete project error:', error);
        res.status(500).json({ error: 'Failed to delete project' });
    }
}



// update project
async function updateProject(req, res) {
    try {
        const { projectId } = req.params;
        const {
            title, description, imageUrl,
            liveUrl, githubUrl, technologies
        } = req.body;

        const cv = await CV.findOne({ user: req.userId });

        if (!cv) {
            return res.status(404).json({ error: 'CV not found' });
        }

        const projectIndex = cv.projects.findIndex(
            p => p._id.toString() === projectId
        );

        if (projectIndex === -1) {
            return res.status(404).json({ error: 'Project not found' });
        }

        cv.projects[projectIndex] = {
            ...cv.projects[projectIndex].toObject(),
            title, description, imageUrl,
            liveUrl, githubUrl, technologies
        };

        await cv.save();

        res.json({
            message: 'Project updated successfully',
            projects: cv.projects
        });
    } catch (error) {
        console.error('Update project error:', error);
        res.status(500).json({ error: 'Failed to update project' });
    }
}

async function toggleWorkHub(req, res) {
    try {
        const user = await User.findById(req.userId);
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        user.isOnWorkHub = !user.isOnWorkHub;
        if (user.isOnWorkHub) {
            user.workHubUploadedAt = new Date();
        } else {
            user.workHubUploadedAt = null;
        }
        await user.save();

        res.json({
            message: user.isOnWorkHub ? 'Profile is now visible on WorkHub' : 'Profile hidden from WorkHub',
            isOnWorkHub: user.isOnWorkHub
        });
    } catch (error) {
        console.error('Toggle WorkHub error:', error);
        res.status(500).json({ error: 'Failed to toggle WorkHub status' });
    }
}

module.exports = { getCV, saveCV, addProject, deleteProject, updateProject, toggleWorkHub };