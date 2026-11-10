const express = require('express');
const router = express.Router();

const caseRoutes = require('./caseRoutes');
const foundPersonRoutes = require('./foundPersonRoutes');
const matchRoutes = require('./matchRoutes');
const custodyRoutes = require('./custodyRoutes');
const adminRoutes = require('./adminRoutes');

router.use('/lost-person-cases', caseRoutes);
router.use('/found-persons', foundPersonRoutes);
router.use('/matches', matchRoutes);
router.use('/custody', custodyRoutes);
router.use('/admin', adminRoutes);

module.exports = router;

