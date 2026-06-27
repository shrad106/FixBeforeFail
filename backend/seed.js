// backend/seed.js
// Run: node backend/seed.js
require('dotenv').config();
const mongoose  = require('mongoose');
const Complaint = require('./models/Complaint');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/fixbeforefail';

const SEEDS = [
  {
    complaintId: 'FBF-MH-2025-4821',
    state: 'MH', city: 'Mumbai',
    location: 'LBS Marg, Kurla West',
    landmark: 'Near Kurla Station East Gate',
    issueType: 'pothole',
    duration: 'over a month',
    description: 'Large pothole approximately 3 feet wide and 6 inches deep on LBS Marg near Kurla station. Caused two accidents last week.',
    name: 'Rahul Sharma', phone: '+91-9876543210', email: 'rahul@example.com',
    assignedDept: 'MSRDC / PWD / BMC / MMRDA',
    deptHelpline: '1800-120-8040 / 022-22694727',
    deptPortal:   'mcgm.gov.in',
    status: 'In Progress',
    timeline: [
      { label: 'Complaint Registered',     note: '10 Jan 2025, 9:00 AM',   done: true,  active: false },
      { label: 'Assigned to BMC Road Dept',note: '10 Jan 2025, 2:30 PM',   done: true,  active: false },
      { label: 'Site Inspection Done',     note: '12 Jan 2025, 11:00 AM',  done: true,  active: false },
      { label: 'Repair Work In Progress',  note: '14 Jan 2025',            done: false, active: true  },
      { label: 'Issue Resolved',           note: 'Expected: 18 Jan 2025',  done: false, active: false },
    ],
  },
  {
    complaintId: 'FBF-TN-2025-3107',
    state: 'TN', city: 'Chennai',
    location: 'Anna Nagar, Block-J',
    landmark: 'Near Anna Nagar Tower',
    issueType: 'water',
    duration: 'about a week',
    description: 'Underground water pipeline burst causing road flooding and water supply disruption for 200+ households.',
    name: 'Priya Lakshmi', phone: '+91-9123456780', email: 'priya@example.com',
    assignedDept: 'TWAD / CMWSSB / TNMWS&DB',
    deptHelpline: '1916 / 044-28592828',
    deptPortal:   'twadboard.gov.in',
    status: 'Resolved',
    timeline: [
      { label: 'Complaint Registered',  note: '5 Jan 2025, 8:00 AM',   done: true, active: false },
      { label: 'Assigned to CMWSSB',    note: '5 Jan 2025, 1:00 PM',   done: true, active: false },
      { label: 'Plumber Dispatched',    note: '6 Jan 2025, 10:00 AM',  done: true, active: false },
      { label: 'Pipe Repaired',         note: '6 Jan 2025, 4:00 PM',   done: true, active: false },
      { label: 'Issue Resolved ✓',      note: '6 Jan 2025',            done: true, active: false },
    ],
  },
  {
    complaintId: 'FBF-DL-2025-7743',
    state: 'DL', city: 'New Delhi',
    location: 'Rohini Sector 14',
    landmark: 'Near Community Centre',
    issueType: 'streetlight',
    duration: '2–4 weeks',
    description: '6 consecutive streetlights (pole nos. 14-201 to 14-206) non-functional for 3 weeks. Area is pitch dark after 8pm.',
    name: 'Amit Gupta', phone: '+91-9988776655',
    assignedDept: 'BSES / BRPL / BYPL / TPDDL',
    deptHelpline: '1912 / 19121',
    deptPortal:   'bsesdelhi.com',
    status: 'Pending',
    timeline: [
      { label: 'Complaint Registered',        note: '13 Jan 2025, 7:30 AM',  done: true,  active: false },
      { label: 'Pending Assignment to BSES',  note: 'Expected: 14 Jan 2025', done: false, active: true  },
      { label: 'Technician Visit',            note: 'TBD',                   done: false, active: false },
      { label: 'Streetlight Repaired',        note: 'TBD',                   done: false, active: false },
      { label: 'Issue Resolved',              note: 'TBD',                   done: false, active: false },
    ],
  },
  {
    complaintId: 'FBF-UP-2025-9920',
    state: 'UP', city: 'Lucknow',
    location: 'Gomti Nagar Extension, Sector 3',
    landmark: 'Near D-Mart',
    issueType: 'garbage',
    duration: 'several months',
    description: 'Garbage not collected for 10 days. Overflowing bins near residential colony. Breeding ground for mosquitoes.',
    name: 'Sunita Verma', phone: '+91-9871234560',
    assignedDept: 'UP Nagar Vikas / Swachh UP',
    deptHelpline: '1076',
    deptPortal:   'upsuda.com',
    status: 'In Progress',
    timeline: [
      { label: 'Complaint Registered',        note: '9 Jan 2025, 10:00 AM', done: true,  active: false },
      { label: 'Routed to Nagar Nigam Ward',  note: '9 Jan 2025, 12:00 PM', done: true,  active: false },
      { label: 'Sanitation Team Dispatched',  note: '10 Jan 2025',          done: false, active: true  },
      { label: 'Area Cleaned',                note: 'TBD',                  done: false, active: false },
      { label: 'Issue Resolved',              note: 'TBD',                  done: false, active: false },
    ],
  },
  {
    complaintId: 'FBF-KA-2025-1102',
    state: 'KA', city: 'Bengaluru',
    location: 'Whitefield Main Road, near Hope Farm Junction',
    landmark: 'Opposite ITPL Gate 2',
    issueType: 'traffic',
    duration: 'several months',
    description: 'Traffic signal at Hope Farm Junction malfunctioning. Green and red show simultaneously causing accidents daily.',
    name: 'Kiran Nair', phone: '+91-9900112233',
    assignedDept: 'Karnataka Traffic Police',
    deptHelpline: '103 / 1800-425-0010',
    deptPortal:   'ksp.gov.in',
    status: 'Pending',
    timeline: [
      { label: 'Complaint Registered',  note: new Date().toLocaleString('en-IN'), done: true,  active: false },
      { label: 'Pending Assignment',    note: 'Expected within 24 hours',         done: false, active: true  },
      { label: 'Site Inspection',       note: 'TBD',                              done: false, active: false },
      { label: 'Signal Repaired',       note: 'TBD',                              done: false, active: false },
      { label: 'Issue Resolved',        note: 'TBD',                              done: false, active: false },
    ],
  },
];

async function seed() {
  try {
    await mongoose.connect(MONGO_URI);
    console.log('✅  MongoDB connected');

    // Upsert each seed (won't duplicate on re-run)
    for (const data of SEEDS) {
      await Complaint.findOneAndUpdate(
        { complaintId: data.complaintId },
        { $setOnInsert: data },
        { upsert: true, new: true }
      );
      console.log(`   ↳ Seeded: ${data.complaintId}`);
    }

    console.log('\n🌱  Seed complete. Sample complaint IDs:');
    SEEDS.forEach(s => console.log(`   • ${s.complaintId}  (${s.status})`));
  } catch (err) {
    console.error('❌  Seed failed:', err.message);
  } finally {
    await mongoose.disconnect();
    process.exit(0);
  }
}

seed();
