/**
 * BIDORA Language Configuration
 * Trilingual support for English, Afaan Oromoo, and Amharic
 */

const SUPPORTED_LANGUAGES = {
  en: {
    code: 'en',
    name: 'English',
    nativeName: 'English',
    flag: '🇬🇧',
    direction: 'ltr',
    isDefault: true
  },
  om: {
    code: 'om',
    name: 'Oromoo',
    nativeName: 'Afaan Oromoo',
    flag: '🇪🇹',
    direction: 'ltr',
    isDefault: false
  },
  am: {
    code: 'am',
    name: 'Amharic',
    nativeName: 'አማርኛ',
    flag: '🇪🇹',
    direction: 'ltr',
    isDefault: false
  }
};

const DEFAULT_LANGUAGE = 'en';

/**
 * Get language code from request
 * Priority: header > query > user preference > default
 */
function getLanguageFromRequest(req) {
  // 1. Check Accept-Language header
  const headerLang = req.headers['accept-language'];
  if (headerLang) {
    const lang = headerLang.split(',')[0].split('-')[0].toLowerCase();
    if (SUPPORTED_LANGUAGES[lang]) {
      return lang;
    }
  }

  // 2. Check query parameter
  if (req.query.lang && SUPPORTED_LANGUAGES[req.query.lang]) {
    return req.query.lang;
  }

  // 3. Check user preference (if authenticated)
  if (req.user && req.user.preferredLanguage && SUPPORTED_LANGUAGES[req.user.preferredLanguage]) {
    return req.user.preferredLanguage;
  }

  // 4. Return default
  return DEFAULT_LANGUAGE;
}

/**
 * Validate language code
 */
function isValidLanguage(lang) {
  return SUPPORTED_LANGUAGES.hasOwnProperty(lang);
}

/**
 * Get language info
 */
function getLanguageInfo(lang) {
  return SUPPORTED_LANGUAGES[lang] || SUPPORTED_LANGUAGES[DEFAULT_LANGUAGE];
}

/**
 * Get all supported languages
 */
function getAllLanguages() {
  return Object.values(SUPPORTED_LANGUAGES);
}

module.exports = {
  SUPPORTED_LANGUAGES,
  DEFAULT_LANGUAGE,
  getLanguageFromRequest,
  isValidLanguage,
  getLanguageInfo,
  getAllLanguages
};
