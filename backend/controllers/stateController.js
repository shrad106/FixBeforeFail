// backend/controllers/stateController.js
const { STATE_DATA, ISSUE_META, resolveDept } = require('../data/stateData');

// GET /api/states  — list all state codes + names
function listStates(req, res) {
  const list = Object.entries(STATE_DATA).map(([code, data]) => ({
    code,
    name: data.name,
  }));
  return res.json({ success: true, states: list });
}

// GET /api/states/:code  — full department directory for a state
function getStateDepts(req, res) {
  const code = req.params.code?.toUpperCase();
  const sd   = STATE_DATA[code];
  if (!sd) return res.status(404).json({ success: false, error: `State code '${code}' not found.` });

  return res.json({
    success: true,
    code,
    name:      sd.name,
    cmHelpline: sd.cm,
    grievancePortal: sd.grievance,
    departments: {
      road:       sd.road,
      water:      sd.water,
      traffic:    sd.traffic,
      streetlight: sd.light,
      garbage:    sd.garbage,
    },
  });
}

// GET /api/states/:code/dept/:issueType  — single dept for state + issue
function getDept(req, res) {
  const code      = req.params.code?.toUpperCase();
  const issueType = req.params.issueType;
  const im        = ISSUE_META[issueType];
  if (!im) return res.status(400).json({ success: false, error: `Unknown issue type '${issueType}'.` });

  const dept = resolveDept(code, issueType);
  const sd   = STATE_DATA[code] || {};

  return res.json({
    success: true,
    state:   sd.name || code,
    issueType,
    issueTitle: im.title,
    issueIcon:  im.icon,
    department: dept,
    cmHelpline: sd.cm       || '1916',
    grievancePortal: sd.grievance || 'pgportal.gov.in',
  });
}

module.exports = { listStates, getStateDepts, getDept };
