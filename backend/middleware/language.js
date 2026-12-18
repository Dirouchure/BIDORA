/**
 * BIDORA Language Middleware
 * Detects and sets user language preference
 */

const { getLanguageFromRequest, DEFAULT_LANGUAGE } = require('../config/languages');
const { createTranslator, transformBilingualResult } = require('../utils/translator');

/**
 * Language detection middleware
 * Adds lang and t (translator) to request object
 */
function languageMiddleware(req, res, next) {
  // Detect language from request
  req.lang = getLanguageFromRequest(req);
  
  // Create translator function for this request
  req.t = createTranslator(req.lang);
  
  // Helper function for bilingual database results
  req.transformBilingual = (data) => transformBilingualResult(data, req.lang);
  
  // Set language header in response
  res.setHeader('Content-Language', req.lang);
  
  next();
}

/**
 * Response wrapper to add translated messages
 */
function enhanceResponse(req, res, next) {
  // Store original json method
  const originalJson = res.json.bind(res);
  
  // Override json method to support translation
  res.json = function(data) {
    // If data has a messageKey, translate it
    if (data && data.messageKey) {
      data.message = req.t(data.messageKey, data.messageData);
      delete data.messageKey;
      delete data.messageData;
    }
    
    // Call original json method
    return originalJson(data);
  };
  
  // Helper methods for common responses
  res.success = function(data, messageKey, messageData = {}) {
    return res.json({
      success: true,
      message: req.t(messageKey, messageData),
      data
    });
  };
  
  res.error = function(messageKey, statusCode = 400, messageData = {}) {
    return res.status(statusCode).json({
      success: false,
      error: req.t(messageKey, messageData)
    });
  };
  
  next();
}

/**
 * Update user language preference
 */
async function updateUserLanguage(req, res) {
  const { language } = req.body;
  const userId = req.user.userId;
  
  if (!['en', 'om'].includes(language)) {
    return res.error('validation.required', 400);
  }
  
  try {
    const { getPool } = require('../config/db');
    const pool = await getPool();
    
    await pool.request()
      .input('UserID', userId)
      .input('Language', language)
      .query('UPDATE Users SET PreferredLanguage = @Language, UpdatedAt = GETDATE() WHERE UserID = @UserID');
    
    // Update user object
    if (req.user) {
      req.user.preferredLanguage = language;
    }
    
    return res.success(
      { language },
      'common.success'
    );
  } catch (error) {
    console.error('Error updating language:', error);
    return res.error('error.serverError', 500);
  }
}

/**
 * Get available languages
 */
function getLanguages(req, res) {
  const { getAllLanguages } = require('../config/languages');
  
  return res.json({
    success: true,
    data: {
      languages: getAllLanguages(),
      current: req.lang
    }
  });
}

module.exports = {
  languageMiddleware,
  enhanceResponse,
  updateUserLanguage,
  getLanguages
};
