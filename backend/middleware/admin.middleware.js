
const jwt = require('jsonwebtoken');
const Admin = require('../models/Admin');

async function requireAdmin(req, res, next) {
    try {
        const authHeader = req.header('Authorization');
        if (!authHeader || !authHeader.startsWith('Bearer '))
            return res.status(401).json({ error: 'Admin authentication required' });

        const token = authHeader.replace('Bearer ', '');
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        if (!decoded.adminId)
            return res.status(403).json({ error: 'Not an admin token' });

        const admin = await Admin.findById(decoded.adminId);
        if (!admin || !admin.isActive)
            return res.status(403).json({ error: 'Admin account inactive' });

        req.admin   = admin;
        req.adminId = admin._id;
        next();
    } catch (err) {
        if (err.name === 'JsonWebTokenError')
            return res.status(401).json({ error: 'Invalid token' });
        if (err.name === 'TokenExpiredError')
            return res.status(401).json({ error: 'Token expired' });
        res.status(500).json({ error: 'Authentication failed' });
    }
}

module.exports = { requireAdmin };