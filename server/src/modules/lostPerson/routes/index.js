const express = require('express');
const router = express.Router();

const caseRoutes = require('./caseRoutes');
const foundPersonRoutes = require('./foundPersonRoutes');
const matchRoutes = require('./matchRoutes');
const custodyRoutes = require('./custodyRoutes');
const adminRoutes = require('./adminRoutes');
const oversightRoutes = require('./oversightRoutes');
const taskRoutes = require('./taskRoutes');
const alertRoutes = require('./alertRoutes');

router.use('/lost-person-cases', caseRoutes);
router.use('/found-persons', foundPersonRoutes);
router.use('/matches', matchRoutes);
router.use('/custody', custodyRoutes);
router.use('/admin', adminRoutes);
router.use('/oversight', oversightRoutes);
router.use('/tasks', taskRoutes);
router.use('/alerts', alertRoutes);

module.exports = router;

