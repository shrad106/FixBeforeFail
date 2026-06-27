// backend/controllers/complaintController.js
const Complaint  = require('../models/Complaint');
const { resolveDept, STATE_DATA, ISSUE_META } = require('../data/stateData');
const { nanoid }  = require('nanoid');
const axios       = require('axios');

// ─── Helper: generate a unique FBF complaint ID ───────────────────────────────
function makeComplaintId(stateCode) {
  const year = new Date().getFullYear();
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `FBF-${(stateCode || 'IN').toUpperCase()}-${year}-${rand}`;
}

// ─── Helper: build AI prompt for the complaint letter ─────────────────────────
function buildDraftPrompt({ state, city, issueType, location, landmark, duration, description, name, phone }) {
  const sd   = STATE_DATA[state?.toUpperCase()] || {};
  const im   = ISSUE_META[issueType] || {};
  const dept = resolveDept(state, issueType);
  const today = new Date().toLocaleDateString('en-IN', { year:'numeric', month:'long', day:'numeric' });

  return `Write a formal civic complaint letter in English for the following civic issue in India. Use the correct Indian government complaint letter format.

State: ${sd.name || state}
City: ${city}
Issue Type: ${im.title || issueType}
Concerned Department: ${dept.dept}
Location of Issue: ${location}${landmark ? ', near ' + landmark : ''}
Duration of Issue: ${duration}
Complainant: ${name}, Mobile: ${phone}
Problem Description: ${description}
Date: ${today}

Letter requirements:
- Address: "To, The [Department Head], ${dept.dept}, ${city}, ${sd.name || state}"
- Subject line: "Sub: Complaint Regarding [issue] at [location]"
- Salutation: "Respected Sir/Madam,"
- Body: Clearly state the problem, location, duration, public impact, and request immediate action
- Conclude with: "Kindly take urgent action. I shall be grateful. / Yours faithfully, ${name}, Mobile: ${phone}, Date: ${today}"
- Keep under 200 words, firm but respectful, state-specific terminology
- Return ONLY the letter text, no extra commentary.`;
}

// ─── POST /api/complaints ─────────────────────────────────────────────────────
async function createComplaint(req, res) {
  try {
    const { state, city, issueType, location, landmark, duration, description, name, phone, email } = req.body;

    // Basic field check (detailed validation done in middleware)
    const dept = resolveDept(state, issueType);
    let complaintId;
    // Ensure uniqueness (extremely unlikely collision but safe)
    let attempts = 0;
    do {
      complaintId = makeComplaintId(state);
      attempts++;
    } while (await Complaint.exists({ complaintId }) && attempts < 5);

    const complaint = await Complaint.create({
      complaintId,
      state, city, location,
      landmark: landmark || '',
      issueType,
      duration: duration || 'a few days',
      description,
      name, phone,
      email: email || '',
      assignedDept:  dept.dept,
      deptHelpline:  dept.hl,
      deptPortal:    dept.portal,
      status: 'Pending',
    });

    return res.status(201).json({
      success: true,
      complaintId: complaint.complaintId,
      status: complaint.status,
      assignedDept: complaint.assignedDept,
      deptHelpline: complaint.deptHelpline,
      deptPortal:   complaint.deptPortal,
      createdAt:    complaint.createdAt,
    });
  } catch (err) {
    console.error('[createComplaint]', err.message);
    return res.status(500).json({ success: false, error: 'Server error. Please try again.' });
  }
}

// ─── GET /api/complaints/:id ──────────────────────────────────────────────────
async function getComplaint(req, res) {
  try {
    const complaint = await Complaint.findOne({ complaintId: req.params.id.toUpperCase() }).lean();
    if (!complaint) return res.status(404).json({ success: false, error: 'Complaint ID not found.' });

    const im = ISSUE_META[complaint.issueType] || {};
    const sd = STATE_DATA[complaint.state]     || {};

    return res.json({
      success: true,
      complaintId:  complaint.complaintId,
      status:       complaint.status,
      issueType:    complaint.issueType,
      issueIcon:    im.icon  || '📋',
      issueTitle:   im.title || 'Civic Issue',
      stateName:    sd.name  || complaint.state,
      city:         complaint.city,
      location:     complaint.location,
      assignedDept: complaint.assignedDept,
      deptHelpline: complaint.deptHelpline,
      deptPortal:   complaint.deptPortal,
      timeline:     complaint.timeline,
      createdAt:    complaint.createdAt,
      updatedAt:    complaint.updatedAt,
    });
  } catch (err) {
    console.error('[getComplaint]', err.message);
    return res.status(500).json({ success: false, error: 'Server error.' });
  }
}

// ─── POST /api/complaints/:id/draft ──────────────────────────────────────────
// Calls Anthropic API to generate the formal complaint letter and saves it.
async function generateDraft(req, res) {
  try {
    const complaint = await Complaint.findOne({ complaintId: req.params.id.toUpperCase() });
    if (!complaint) return res.status(404).json({ success: false, error: 'Complaint not found.' });

    const prompt = buildDraftPrompt({
      state:       complaint.state,
      city:        complaint.city,
      issueType:   complaint.issueType,
      location:    complaint.location,
      landmark:    complaint.landmark,
      duration:    complaint.duration,
      description: complaint.description,
      name:        complaint.name,
      phone:       complaint.phone,
    });

    const ANTHROPIC_KEY = process.env.ANTHROPIC_API_KEY;
    if (!ANTHROPIC_KEY) {
      return res.status(503).json({ success: false, error: 'AI service not configured. Set ANTHROPIC_API_KEY in .env' });
    }

    const aiRes = await axios.post(
      'https://api.anthropic.com/v1/messages',
      {
        model:      'claude-sonnet-4-6',
        max_tokens: 1000,
        messages:   [{ role: 'user', content: prompt }],
      },
      {
        headers: {
          'x-api-key':         ANTHROPIC_KEY,
          'anthropic-version': '2023-06-01',
          'Content-Type':      'application/json',
        },
        timeout: 30000,
      }
    );

    const draft = aiRes.data.content.map(b => b.text || '').join('');
    complaint.draftLetter = draft;
    await complaint.save();

    return res.json({ success: true, draft });
  } catch (err) {
    const msg = err.response?.data?.error?.message || err.message;
    console.error('[generateDraft]', msg);
    return res.status(502).json({ success: false, error: 'AI draft generation failed.', detail: msg });
  }
}

// ─── POST /api/complaints/:id/translate ──────────────────────────────────────
// Uses LibreTranslate (free, no key needed on default public instance).
async function translateDraft(req, res) {
  try {
    const { targetLang } = req.body;
    if (!targetLang) return res.status(400).json({ success: false, error: 'targetLang is required.' });

    const complaint = await Complaint.findOne({ complaintId: req.params.id.toUpperCase() });
    if (!complaint) return res.status(404).json({ success: false, error: 'Complaint not found.' });

    const textToTranslate = complaint.draftLetter || complaint.description;
    if (!textToTranslate) return res.status(400).json({ success: false, error: 'Generate the draft letter first.' });

    // If English requested, just return the existing draft
    if (targetLang === 'en') {
      return res.json({ success: true, translated: textToTranslate, lang: 'en' });
    }

    // LibreTranslate — uses the public instance at libretranslate.com
    // For production: self-host (docker run -p 5000:5000 libretranslate/libretranslate)
    const LIBRE_URL = process.env.LIBRETRANSLATE_URL || 'https://libretranslate.com';
    const LIBRE_KEY = process.env.LIBRETRANSLATE_KEY || '';   // optional on self-hosted

    const ltRes = await axios.post(
      `${LIBRE_URL}/translate`,
      {
        q:      textToTranslate,
        source: 'en',
        target: targetLang,
        format: 'text',
        ...(LIBRE_KEY && { api_key: LIBRE_KEY }),
      },
      { timeout: 20000 }
    );

    const translated = ltRes.data.translatedText;
    complaint.translatedLetter = translated;
    complaint.translatedLang   = targetLang;
    await complaint.save();

    return res.json({ success: true, translated, lang: targetLang });
  } catch (err) {
    const detail = err.response?.data?.error || err.message;
    console.error('[translateDraft]', detail);
    // Graceful fallback: tell client to use browser-side translation
    return res.status(502).json({
      success: false,
      error:   'Translation service unavailable.',
      detail,
      fallback: 'Copy the English draft and use translate.google.com to translate manually.',
    });
  }
}

// ─── PATCH /api/complaints/:id/status ─────────────────────────────────────────
// Admin / internal endpoint to update status + timeline.
async function updateStatus(req, res) {
  try {
    const { status, timelineLabel, timelineNote } = req.body;
    const VALID = ['Pending', 'In Progress', 'Resolved', 'Rejected'];
    if (!VALID.includes(status)) {
      return res.status(400).json({ success: false, error: `status must be one of: ${VALID.join(', ')}` });
    }

    const complaint = await Complaint.findOne({ complaintId: req.params.id.toUpperCase() });
    if (!complaint) return res.status(404).json({ success: false, error: 'Complaint not found.' });

    complaint.status = status;

    // Mark all previous active dots as done, add new event
    complaint.timeline.forEach(t => { if (t.active) { t.active = false; t.done = true; } });
    const isResolved = status === 'Resolved' || status === 'Rejected';
    complaint.timeline.push({
      label:  timelineLabel || status,
      note:   timelineNote  || `Status updated to ${status}`,
      done:   isResolved,
      active: !isResolved,
      timestamp: new Date(),
    });

    await complaint.save();
    return res.json({ success: true, complaintId: complaint.complaintId, status: complaint.status, timeline: complaint.timeline });
  } catch (err) {
    console.error('[updateStatus]', err.message);
    return res.status(500).json({ success: false, error: 'Server error.' });
  }
}

// ─── GET /api/complaints (list with filters) ──────────────────────────────────
async function listComplaints(req, res) {
  try {
    const { state, issueType, status, page = 1, limit = 20 } = req.query;
    const filter = {};
    if (state)     filter.state     = state.toUpperCase();
    if (issueType) filter.issueType = issueType;
    if (status)    filter.status    = status;

    const skip  = (parseInt(page) - 1) * parseInt(limit);
    const [docs, total] = await Promise.all([
      Complaint.find(filter).sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit)).lean(),
      Complaint.countDocuments(filter),
    ]);

    return res.json({
      success: true,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
      complaints: docs.map(c => ({
        complaintId:  c.complaintId,
        issueType:    c.issueType,
        state:        c.state,
        city:         c.city,
        status:       c.status,
        assignedDept: c.assignedDept,
        createdAt:    c.createdAt,
      })),
    });
  } catch (err) {
    console.error('[listComplaints]', err.message);
    return res.status(500).json({ success: false, error: 'Server error.' });
  }
}

module.exports = { createComplaint, getComplaint, generateDraft, translateDraft, updateStatus, listComplaints };
