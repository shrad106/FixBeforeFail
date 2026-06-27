// backend/routes/states.js
const express = require('express');
const router  = express.Router();
const { listStates, getStateDepts, getDept } = require('../controllers/stateController');

router.get('/',                        listStates);
router.get('/:code',                   getStateDepts);
router.get('/:code/dept/:issueType',   getDept);

module.exports = router;
