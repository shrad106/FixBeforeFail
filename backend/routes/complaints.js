// backend/routes/complaints.js
const express  = require('express');
const router   = express.Router();
const rateLimit = require('express-rate-limit');

const {
  createComplaint,
  getComplaint,
  generateDraft,
  translateDraft,
  updateStatus,
  listComplaints,
} = require('../controllers/complaintController');

const { validateComplaint } = require('../middleware/validate');

// Rate limits
const submitLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,  // 15 min
  max: 10,
  message: { success: false, error: 'Too many submissions. Please wait 15 minutes.' },
  standardHeaders: true,
  legacyHeaders: false,
});

const aiLimiter = rateLimit({
  windowMs: 60 * 1000,  // 1 min
  max: 5,
  message: { success: false, error: 'Too many AI requests. Please wait a minute.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// ── Routes ───────────────────────────────────────────────────────────────────
// List complaints (admin / dashboard use)
router.get('/',            listComplaints);

// File a new complaint
router.post('/', submitLimiter, validateComplaint, createComplaint);

// Get complaint by ID (tracking)
router.get('/:id',         getComplaint);

// Generate AI draft for an existing complaint
router.post('/:id/draft',  aiLimiter, generateDraft);

// Translate the draft to a target language
router.post('/:id/translate', aiLimiter, translateDraft);

// Update complaint status (internal / admin)
router.patch('/:id/status', updateStatus);

module.exports = router;
