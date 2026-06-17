
const express = require('express');
const router = express.Router();
const companyController = require('../controllers/company.controller');
const { 
    authenticate, 
    requireAccountType 
} = require('../middleware/auth.middleware');

// Only companies can access these routes
router.get(
    '/candidates',
    authenticate,
    requireAccountType('company'),
    companyController.getCandidates
);

router.get(
    '/profile',
    authenticate,
    requireAccountType('company'),
    companyController.getCompanyProfile
);

router.put(
    '/profile',
    authenticate,
    requireAccountType('company'),
    companyController.updateCompanyProfile
);

router.post(
    '/hire',
    authenticate,
    requireAccountType('company'),
    companyController.hireCandidate
);

router.post(
    '/connect',
    authenticate,
    requireAccountType('company'),
    companyController.connectCandidate
);

router.get(
    '/preferences',
    authenticate,
    requireAccountType('company'),
    companyController.getPreferences
);

router.put(
    '/preferences',
    authenticate,
    requireAccountType('company'),
    companyController.setPreferences
);

router.get(
    '/hires',
    authenticate,
    requireAccountType('company'),
    companyController.getHires
);

module.exports = router;
const mongoose = require('mongoose');
const dotenv   = require('dotenv');
const path     = require('path');
const Admin    = require('../models/Admin');

dotenv.config({ path: path.join(__dirname, '../.env') });

async function seedAdmin() {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log('✅ Connected to MongoDB');

        const exists = await Admin.findOne({ email: 'admin@platform.com' });
        if (exists) {
            console.log('ℹ️  Admin already exists');
            process.exit(0);
        }

        await Admin.create({
            email:    'omnia@platform.com',
            password: 'omnia2004',
            name:     'Omnia Abdo',
            role:     'superadmin'
        });

        console.log('✅ Admin created!');
        console.log('   Email   : omnia@platform.com');
        console.log('   Password: omnia2004');
        process.exit(0);
    } catch (err) {
        console.error('❌ Error:', err.message);
        process.exit(1);
    }
}

seedAdmin();