# BIDORA Bilingual System Documentation

## Overview
BIDORA supports two languages:
- **English (en)** - Default language
- **Afaan Oromoo (om)** - Oromo language

## Language Detection Priority
1. `Accept-Language` HTTP header
2. `lang` query parameter (e.g., `?lang=om`)
3. User's saved language preference (from database)
4. Default language (English)

## Usage in Backend

### In Controllers
```javascript
// Use the translator function
router.get('/example', (req, res) => {
  const message = req.t('common.welcome');
  res.json({ message });
});

// Use enhanced response methods
router.post('/example', async (req, res) => {
  try {
    // ... your logic
    return res.success(data, 'product.productAdded');
  } catch (error) {
    return res.error('error.serverError', 500);
  }
});

// Transform bilingual database results
router.get('/products', async (req, res) => {
  const products = await getProductsFromDB();
  const transformed = req.transformBilingual(products);
  return res.json({ data: transformed });
});
```

### Database Bilingual Fields
Database tables store bilingual content with naming convention:
- English field: `FieldName` (e.g., `ProductName`, `Description`)
- Oromoo field: `FieldNameOromoo` (e.g., `ProductNameOromoo`, `DescriptionOromoo`)

The system automatically selects the appropriate field based on user language.

## Translation Keys Structure

Translation files (`en.json` and `om.json`) are organized by category:

```json
{
  "common": { ... },
  "auth": { ... },
  "product": { ... },
  "cart": { ... },
  "order": { ... },
  "payment": { ... },
  "auction": { ... },
  "liveShopping": { ... },
  "seller": { ... },
  "admin": { ... },
  "notification": { ... },
  "review": { ... },
  "message": { ... },
  "category": { ... },
  "validation": { ... },
  "error": { ... }
}
```

## API Endpoints

### Get Available Languages
```
GET /api/languages
Response: {
  "success": true,
  "data": {
    "languages": [
      { "code": "en", "name": "English", "nativeName": "English", "direction": "ltr", "isDefault": true },
      { "code": "om", "name": "Oromoo", "nativeName": "Afaan Oromoo", "direction": "ltr", "isDefault": false }
    ],
    "current": "en"
  }
}
```

### Update User Language Preference
```
PUT /api/languages/preference
Headers: Authorization: Bearer <token>
Body: { "language": "om" }
Response: {
  "success": true,
  "message": "Success",
  "data": { "language": "om" }
}
```

### Get Translations for Frontend
```
GET /api/languages/translations/om
Response: {
  "success": true,
  "data": {
    "language": "om",
    "translations": { ... all Oromoo translations ... }
  }
}
```

## Adding New Translations

1. Add the key-value pair to both `en.json` and `om.json`
2. Use dot notation for nested keys (e.g., `category.newKey`)
3. Keep the structure consistent across both files
4. Use placeholders for dynamic values: `{placeholder}`

Example:
```json
{
  "product": {
    "priceRange": "Price: {min} - {max} {currency}"
  }
}
```

Usage:
```javascript
req.t('product.priceRange', { min: 100, max: 500, currency: 'ETB' });
// Output: "Price: 100 - 500 ETB"
```

## Frontend Integration

The frontend can:
1. Fetch translations using `/api/languages/translations/:lang`
2. Set language via query parameter: `?lang=om`
3. Store user preference and send with requests
4. Use the `Accept-Language` header

Example frontend request:
```javascript
fetch('/api/products?lang=om', {
  headers: {
    'Accept-Language': 'om',
    'Authorization': 'Bearer <token>'
  }
});
```

## Best Practices

1. **Always use translation keys** instead of hardcoded strings
2. **Keep translations short and clear**
3. **Test both languages** before deploying
4. **Use appropriate terminology** for Ethiopian context
5. **Respect cultural nuances** in Afaan Oromoo translations
6. **Update both files simultaneously** when adding new keys
7. **Use consistent terminology** across the application

## Maintenance

- Translation files are loaded on server startup
- In development, restart server after modifying translation files
- For production, consider implementing hot reload
- Regularly review and update translations based on user feedback
- Keep backup copies of translation files

## Common Translation Pairs

| English | Afaan Oromoo |
|---------|--------------|
| Welcome | Baga Nagaan Dhuftan |
| Product | Meeshaa |
| Price | Gatii |
| Buy | Biti |
| Sell | Gurguri |
| Order | Ajaja |
| Payment | Kaffaltii |
| Seller | Gurgurtaa |
| Buyer | Bitaa |
| Search | Barbaadi |
| Cart | Gaarii Bittaa |
| Category | Gosa |
| Delivery | Geejjiba |
