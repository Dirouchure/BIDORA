/**
 * BIDORA Translation Utility
 * Handles translation of messages based on user language preference
 */

const fs = require('fs');
const path = require('path');
const { DEFAULT_LANGUAGE } = require('../config/languages');

// Load translation files
const translations = {};

function loadTranslations() {
  const localesDir = path.join(__dirname, '..', 'locales');
  const files = fs.readdirSync(localesDir);
  
  files.forEach(file => {
    if (file.endsWith('.json')) {
      const lang = file.replace('.json', '');
      const filePath = path.join(localesDir, file);
      translations[lang] = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    }
  });
}

// Load translations on startup
loadTranslations();

/**
 * Get nested property from object using dot notation
 * e.g., "auth.login" => translations.auth.login
 */
function getNestedProperty(obj, path) {
  return path.split('.').reduce((current, prop) => current?.[prop], obj);
}

/**
 * Translate a key to the specified language
 * @param {string} key - Translation key (e.g., "auth.login")
 * @param {string} lang - Language code (e.g., "en", "om")
 * @param {object} replacements - Object with placeholder replacements
 * @returns {string} - Translated text
 */
function translate(key, lang = DEFAULT_LANGUAGE, replacements = {}) {
  // Get translation for specified language
  let translation = getNestedProperty(translations[lang], key);
  
  // Fallback to default language if not found
  if (!translation && lang !== DEFAULT_LANGUAGE) {
    translation = getNestedProperty(translations[DEFAULT_LANGUAGE], key);
  }
  
  // Return key if no translation found
  if (!translation) {
    return key;
  }
  
  // Replace placeholders
  Object.keys(replacements).forEach(placeholder => {
    translation = translation.replace(
      new RegExp(`{${placeholder}}`, 'g'),
      replacements[placeholder]
    );
  });
  
  return translation;
}

/**
 * Create translator function bound to specific language
 */
function createTranslator(lang = DEFAULT_LANGUAGE) {
  return (key, replacements) => translate(key, lang, replacements);
}

/**
 * Get bilingual field value based on user language
 * Returns Oromoo version if language is 'om' and field exists, otherwise English
 */
function getBilingualField(obj, fieldName, lang = DEFAULT_LANGUAGE) {
  if (lang === 'om') {
    const oromooField = fieldName + 'Oromoo';
    if (obj[oromooField]) {
      return obj[oromooField];
    }
  }
  return obj[fieldName] || '';
}

/**
 * Transform database result to include language-specific fields
 */
function transformBilingualResult(result, lang = DEFAULT_LANGUAGE) {
  if (!result) return result;
  
  if (Array.isArray(result)) {
    return result.map(item => transformBilingualResult(item, lang));
  }
  
  const transformed = { ...result };
  
  // Common bilingual fields
  const bilingualFields = [
    'ProductName',
    'Description',
    'CategoryName',
    'BusinessName',
    'BusinessDescription',
    'Title',
    'Message',
    'RoleName'
  ];
  
  bilingualFields.forEach(field => {
    if (transformed.hasOwnProperty(field)) {
      transformed[field] = getBilingualField(transformed, field, lang);
    }
  });
  
  return transformed;
}

/**
 * Reload translations (useful for hot reload in development)
 */
function reloadTranslations() {
  Object.keys(translations).forEach(key => delete translations[key]);
  loadTranslations();
}

module.exports = {
  translate,
  createTranslator,
  getBilingualField,
  transformBilingualResult,
  reloadTranslations,
  translations
};
