/**
 * Centralized Error Handler
 * Prevents exposure of sensitive information like SQL queries, stack traces, etc.
 */

/**
 * Sanitize error for client response
 * @param {Error} error - The error object
 * @param {string} context - Context/route where error occurred (for logging)
 * @returns {object} - Sanitized error object safe for client
 */
function sanitizeError(error, context = 'Unknown') {
  // Log full error details server-side for debugging
  console.error(`[${context} Error]:`, {
    message: error.message,
    stack: process.env.NODE_ENV === 'development' ? error.stack : undefined,
    code: error.code
  });

  // Return generic message to client (never expose internals)
  return {
    error: 'An error occurred while processing your request. Please try again later.'
  };
}

/**
 * Send error response to client
 * @param {object} res - HTTP response object
 * @param {Error} error - The error object
 * @param {string} context - Context/route where error occurred
 * @param {number} statusCode - HTTP status code (default: 500)
 */
function sendErrorResponse(res, error, context = 'Unknown', statusCode = 500) {
  const sanitized = sanitizeError(error, context);
  res.writeHead(statusCode, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(sanitized));
}

module.exports = {
  sanitizeError,
  sendErrorResponse
};
