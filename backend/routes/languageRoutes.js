/**
 * BIDORA Language Routes
 * Routes for language management
 */

const express = require('express');
const router = express.Router();
const { updateUserLanguage, getLanguages } = require('../middleware/language');
const { authenticate } = require('../middleware/auth');

/**
 * GET /api/languages
 * Get available languages
 */
router.get('/', getLanguages);

/**
 * PUT /api/languages/preference
 * Update user language preference
 * Requires authentication
 */
router.put('/preference', authenticate, updateUserLanguage);

/**
 * GET /api/languages/translations/:lang
 * Get all translations for a language (for frontend)
 */
router.get('/translations/:lang', (req, res) => {
  const { lang } = req.params;
  const { translations } = require('../utils/translator');
  
  if (!translations[lang]) {
    return res.status(404).json({
      success: false,
      error: 'Language not found'
    });
  }
  
  return res.json({
    success: true,
    data: {
      language: lang,
      translations: translations[lang]
    }
  });
});

module.exports = router;
