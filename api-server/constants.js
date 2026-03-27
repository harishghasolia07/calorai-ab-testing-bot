// API Server Constants

// A/B Test Groups
const AB_GROUPS = {
  CONTROL: 'control',
  TEST: 'test'
};

// Event Names for Analytics
const EVENT_NAMES = {
  USER_CREATED: 'user_created',
  MEAL_LOGGED: 'meal_logged',
  ONBOARDING_STARTED: 'onboarding_started',
  ONBOARDING_COMPLETED: 'onboarding_completed'
};

// Error Messages
const ERROR_MESSAGES = {
  DATABASE: 'Database error',
  NOT_FOUND: 'Not found',
  USER_NOT_FOUND: 'User not found',
  MEAL_NOT_FOUND: 'Meal not found',
  INVALID_INPUT: 'Invalid input',
  MISSING_PARAMS: 'Missing required parameters'
};

// HTTP Status Codes
const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  BAD_REQUEST: 400,
  NOT_FOUND: 404,
  SERVER_ERROR: 500
};

// Rate Limiting
const RATE_LIMIT = {
  WINDOW_MS: 15 * 60 * 1000, // 15 minutes
  MAX_REQUESTS: 1000
};

// Query Defaults
const QUERY_DEFAULTS = {
  LIMIT: 10,
  OFFSET: 0,
  DAYS: 7
};

module.exports = {
  AB_GROUPS,
  EVENT_NAMES,
  ERROR_MESSAGES,
  HTTP_STATUS,
  RATE_LIMIT,
  QUERY_DEFAULTS
};
