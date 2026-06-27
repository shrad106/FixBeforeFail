// backend/middleware/validate.js
const { STATE_DATA } = require('../data/stateData');

const VALID_ISSUE_TYPES = ['pothole', 'water', 'traffic', 'streetlight', 'garbage'];
const VALID_STATES      = Object.keys(STATE_DATA);

/**
 * Validates the request body for POST /api/complaints
 * Returns 400 with a descriptive error if any required field is missing or invalid.
 */
function validateComplaint(req, res, next) {
  const { state, city, issueType, location, name, phone, description } = req.body;
  const errors = [];

  if (!state)                             errors.push('state is required.');
  else if (!VALID_STATES.includes(state.toUpperCase())) errors.push(`'${state}' is not a valid state/UT code.`);

  if (!city?.trim())                      errors.push('city is required.');
  if (!issueType)                         errors.push('issueType is required.');
  else if (!VALID_ISSUE_TYPES.includes(issueType)) errors.push(`issueType must be one of: ${VALID_ISSUE_TYPES.join(', ')}`);
  if (!location?.trim())                  errors.push('location is required.');
  if (!name?.trim())                      errors.push('name is required.');
  if (!phone?.trim())                     errors.push('phone is required.');
  else if (!/^[0-9+\-\s]{7,15}$/.test(phone.trim())) errors.push('phone format is invalid.');
  if (!description?.trim())              errors.push('description is required.');
  else if (description.trim().length < 10) errors.push('description must be at least 10 characters.');

  if (errors.length) {
    return res.status(400).json({ success: false, errors });
  }

  // Normalise state to uppercase before passing to controller
  req.body.state = state.toUpperCase();
  next();
}

module.exports = { validateComplaint };
