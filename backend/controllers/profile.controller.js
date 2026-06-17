const User = require('../models/User');
const Notification = require('../models/Notification');

// Get student profile
async function getProfile(req, res) {
    try {
        const user = await User.findById(req.userId)
            .select('-password')
            .populate('recommendedTrack');

        if (!user) {
            return res.status(404).json({ 
                error: 'User not found' 
            });
        }

        res.json({ 
            profile: user,
            interviewHistory: user.interviewHistory || [],
            lastInterviewScore: user.lastInterviewScore || null
        });

    } catch (error) {
        console.error('Get profile error:', error);
        res.status(500).json({ 
            error: 'Failed to get profile' 
        });
    }
}

// Update student profile
async function updateProfile(req, res) {
    try {
        // Fields that students can update
        const allowedFields = [
            'fullName',
            'phone', 
            'university',
            'major',
            'graduationYear'
        ];

        // Build update object with only allowed fields
        const updateData = {};
        allowedFields.forEach(field => {
            if (req.body[field] !== undefined) {
                updateData[field] = req.body[field];
            }
        });

        // Update in database
        const updatedUser = await User.findByIdAndUpdate(
            req.userId,
            updateData,
            { new: true } // Return updated document
        ).select('-password');

        if (!updatedUser) {
            return res.status(404).json({ 
                error: 'User not found' 
            });
        }

        res.json({ 
            message: 'Profile updated successfully',
            profile: updatedUser 
        });

    } catch (error) {
        console.error('Update profile error:', error);
        res.status(500).json({ 
            error: 'Failed to update profile' 
        });
    }
}

async function getNotifications(req, res) {
    try {
        const notifications = await Notification.find({ userId: req.userId })
            .sort({ createdAt: -1 })
            .limit(50);
        res.json({ notifications });
    } catch (error) {
        console.error('Get notifications error:', error);
        res.status(500).json({ error: 'Failed to get notifications' });
    }
}

async function markNotificationRead(req, res) {
    try {
        const notification = await Notification.findOneAndUpdate(
            { _id: req.params.id, userId: req.userId },
            { read: true },
            { new: true }
        );
        if (!notification) {
            return res.status(404).json({ error: 'Notification not found' });
        }
        res.json({ notification });
    } catch (error) {
        console.error('Mark notification read error:', error);
        res.status(500).json({ error: 'Failed to mark notification as read' });
    }
}

module.exports = { getProfile, updateProfile, getNotifications, markNotificationRead };