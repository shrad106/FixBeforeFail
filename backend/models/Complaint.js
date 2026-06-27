// backend/models/Complaint.js
const mongoose = require('mongoose');

const TimelineEventSchema = new mongoose.Schema({
  label:     { type: String, required: true },
  note:      { type: String, default: '' },
  timestamp: { type: Date, default: Date.now },
  done:      { type: Boolean, default: false },
  active:    { type: Boolean, default: false },
}, { _id: false });

const ComplaintSchema = new mongoose.Schema({
  complaintId: {
    type: String,
    required: true,
    unique: true,
    index: true,
  },

  // Location
  state:    { type: String, required: true, uppercase: true, trim: true },
  city:     { type: String, required: true, trim: true },
  location: { type: String, required: true, trim: true },
  landmark: { type: String, default: '', trim: true },

  // Issue
  issueType: {
    type: String,
    required: true,
    enum: ['pothole', 'water', 'traffic', 'streetlight', 'garbage'],
  },
  duration:    { type: String, default: 'a few days' },
  description: { type: String, required: true, trim: true },

  // Complainant
  name:  { type: String, required: true, trim: true },
  phone: { type: String, required: true, trim: true },
  email: { type: String, default: '', trim: true, lowercase: true },

  // AI-generated content
  draftLetter:     { type: String, default: '' },
  translatedLetter:{ type: String, default: '' },
  translatedLang:  { type: String, default: 'en' },

  // Status
  status: {
    type: String,
    enum: ['Pending', 'In Progress', 'Resolved', 'Rejected'],
    default: 'Pending',
  },

  // Routing
  assignedDept:    { type: String, default: '' },
  deptHelpline:    { type: String, default: '' },
  deptPortal:      { type: String, default: '' },

  // Timeline
  timeline: [TimelineEventSchema],
}, {
  timestamps: true,   // adds createdAt + updatedAt
  versionKey: false,
});

// Auto-build initial timeline before first save
ComplaintSchema.pre('save', function (next) {
  if (this.isNew && this.timeline.length === 0) {
    this.timeline = [
      { label: 'Complaint Registered', note: `Received on ${new Date().toLocaleString('en-IN')}`, done: true,  active: false },
      { label: 'Pending Assignment',   note: 'Expected within 24 hours',                          done: false, active: true  },
      { label: 'Site Inspection',      note: 'TBD',                                               done: false, active: false },
      { label: 'Work In Progress',     note: 'TBD',                                               done: false, active: false },
      { label: 'Issue Resolved',       note: 'TBD',                                               done: false, active: false },
    ];
  }
  next();
});

module.exports = mongoose.model('Complaint', ComplaintSchema);
