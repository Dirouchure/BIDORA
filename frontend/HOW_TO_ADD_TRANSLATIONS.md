# How to Add Translations to Any Page

## Step 1: Import useLanguage Hook

At the top of your component file:

```javascript
import { useLanguage } from '../contexts/LanguageContext'
```

## Step 2: Use the Hook

Inside your component:

```javascript
function MyComponent() {
  const { t } = useLanguage()
  
  // ... rest of component
}
```

## Step 3: Replace Hardcoded Text

### Before:
```javascript
<h1>Products</h1>
<button>Add to Cart</button>
<p>Search products...</p>
```

### After:
```javascript
<h1>{t('products.title')}</h1>
<button>{t('products.add_to_cart')}</button>
<p>{t('products.search_placeholder')}</p>
```

## Available Translation Keys

### Navigation (nav.*)
- `t('nav.home')` → Home / Mana / መነሻ
- `t('nav.products')` → Products / Oomishaalee / ምርቶች
- `t('nav.cart')` → Cart / Qaruuraa / ጋሪ
- `t('nav.login')` → Login / Seeni / ግባ
- `t('nav.register')` → Register / Galmaa'i / ተመዝገብ

### Common (common.*)
- `t('common.search')` → Search / Barbaadi / ፈልግ
- `t('common.save')` → Save / Olkaa'i / አስቀምጥ
- `t('common.cancel')` → Cancel / Dhiisi / ሰርዝ
- `t('common.loading')` → Loading... / Fe'aa jira... / በመጫን ላይ...
- `t('common.error')` → Error / Dogongora / ስህተት
- `t('common.success')` → Success / Milkaa'ina / ተሳክቷል

### Products (products.*)
- `t('products.title')` → Products
- `t('products.add_to_cart')` → Add to Cart
- `t('products.view_details')` → View Details
- `t('products.search_placeholder')` → Search products...
- `t('products.in_stock')` → In Stock
- `t('products.out_of_stock')` → Out of Stock
- `t('products.price')` → Price
- `t('products.rating')` → Rating
- `t('products.reviews')` → Reviews

### Auth (auth.*)
- `t('auth.email')` → Email Address
- `t('auth.password')` → Password
- `t('auth.login_title')` → Sign In to Your Account
- `t('auth.register_title')` → Create Your Account
- `t('auth.full_name')` → Full Name
- `t('auth.phone_number')` → Phone Number

### Cart (cart.*)
- `t('cart.title')` → Shopping Cart
- `t('cart.empty')` → Your cart is empty
- `t('cart.checkout')` → Proceed to Checkout
- `t('cart.total')` → Total
- `t('cart.remove')` → Remove

## Example: Complete Page Translation

```javascript
import { useLanguage } from '../contexts/LanguageContext'

function ProductsPage() {
  const { t } = useLanguage()
  
  return (
    <div>
      <h1>{t('products.title')}</h1>
      
      <input 
        type="search" 
        placeholder={t('products.search_placeholder')}
      />
      
      <button>{t('products.add_to_cart')}</button>
      
      <span>{t('products.price')}: 1000 ETB</span>
      
      {inStock ? (
        <span>{t('products.in_stock')}</span>
      ) : (
        <span>{t('products.out_of_stock')}</span>
      )}
    </div>
  )
}
```

## Adding New Translations

Edit: `/frontend/src/contexts/LanguageContext.jsx`

Add to all three language objects (en, om, am):

```javascript
const translations = {
  en: {
    mySection: {
      myKey: 'English Text'
    }
  },
  om: {
    mySection: {
      myKey: 'Oromoo Text'
    }
  },
  am: {
    mySection: {
      myKey: 'Amharic Text'
    }
  }
}
```

Then use: `t('mySection.myKey')`

## Quick Reference

✅ **Updated Pages:**
- Navbar ✓
- Login ✓
- Register ✓

📝 **Need to Update:**
- Products page
- Home page
- About page
- Cart page
- Checkout page
- Dashboard pages

Just follow the 3 steps above for each page!
