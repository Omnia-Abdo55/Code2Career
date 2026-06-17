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
    '/candidates/:id',
    authenticate,
    requireAccountType('company'),
    companyController.getCandidateDetail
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

router.get(
    '/dashboard',
    authenticate,
    requireAccountType('company'),
    companyController.getDashboardStats
);

module.exports = router;