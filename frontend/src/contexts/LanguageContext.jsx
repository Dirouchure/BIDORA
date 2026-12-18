import { createContext, useContext, useState, useEffect } from 'react'

const LanguageContext = createContext()

// Translation files
const translations = {
  en: {
    // Navigation
    nav: {
      home: 'Home',
      products: 'Products',
      auctions: 'Auctions',
      live_shopping: 'Live Shopping',
      about: 'About',
      contact: 'Contact',
      cart: 'Cart',
      login: 'Login',
      register: 'Register',
      logout: 'Logout',
      my_account: 'My Account',
      dashboard: 'Dashboard',
      orders: 'Orders',
      messages: 'Messages',
      notifications: 'Notifications',
      profile: 'Profile',
      admin: 'Admin',
      delivery: 'Delivery',
      add_product: 'Add Product'
    },
    
    // Common
    common: {
      welcome: 'Welcome',
      search: 'Search',
      filter: 'Filter',
      sort: 'Sort',
      save: 'Save',
      cancel: 'Cancel',
      delete: 'Delete',
      edit: 'Edit',
      view: 'View',
      loading: 'Loading...',
      error: 'Error',
      success: 'Success',
      yes: 'Yes',
      no: 'No',
      ok: 'OK',
      close: 'Close',
      checkout: 'Checkout',
      delivery_info: 'Delivery Information',
      order_summary: 'Order Summary',
      place_order: 'Place Order',
      processing: 'Processing...'
    },
    
    // Products
    products: {
      title: 'Products',
      all_products: 'All Products',
      search_products: 'Search Products',
      search_placeholder: 'Search products...',
      category: 'Category',
      all_categories: 'All Categories',
      condition: 'Condition',
      all_conditions: 'All Conditions',
      price_range: 'Price Range',
      sort_by: 'Sort By',
      newest: 'Newest First',
      newest_first: 'Newest First',
      price_low: 'Price: Low to High',
      price_low_high: 'Price: Low to High',
      price_high: 'Price: High to Low',
      price_high_low: 'Price: High to Low',
      popular: 'Most Popular',
      most_popular: 'Most Popular',
      highest_rated: 'Highest Rated',
      in_stock: 'In Stock',
      out_of_stock: 'Out of Stock',
      add_to_cart: 'Add to Cart',
      adding: 'Adding...',
      view_details: 'View Details',
      price: 'Price',
      rating: 'Rating',
      reviews: 'Reviews',
      sold: 'Sold',
      new: 'NEW',
      added_to_cart: 'added to cart!',
      please_login: 'Please login to add items to cart',
      session_expired: 'Session expired. Please login again',
      product_not_found: 'Product not found',
      failed_add_cart: 'Failed to add to cart. Please try again'
    },
    
    // Auth
    auth: {
      login_title: 'Sign In to Your Account',
      register_title: 'Create Your Account',
      email: 'Email Address',
      password: 'Password',
      confirm_password: 'Confirm Password',
      full_name: 'Full Name',
      phone_number: 'Phone Number',
      preferred_language: 'Preferred Language',
      i_want_to: 'I want to',
      buy_products: 'Buy Products',
      sell_products: 'Sell Products',
      remember_me: 'Remember me',
      forgot_password: 'Forgot password?',
      sign_in: 'Sign In',
      create_account: 'Create Account',
      already_have_account: 'Already have an account?',
      dont_have_account: "Don't have an account?",
      login_here: 'Login here',
      create_one: 'Create one',
      fill_test_credentials: 'Fill Test Credentials',
      demo_account: 'Demo Account'
    },
    
    // Cart & Checkout
    cart: {
      title: 'Shopping Cart',
      empty: 'Your cart is empty',
      continue_shopping: 'Continue Shopping',
      subtotal: 'Subtotal',
      total: 'Total',
      checkout: 'Proceed to Checkout',
      remove: 'Remove',
      quantity: 'Quantity',
      update: 'Update Cart'
    },
    
    // Dashboard
    dashboard: {
      welcome: 'Welcome back',
      subtitle: "Here's what's happening with your account",
      my_orders: 'My Orders',
      my_orders_desc: 'View and track your orders',
      shopping_cart: 'Shopping Cart',
      shopping_cart_desc: 'View items in your cart',
      wishlist: 'Wishlist',
      wishlist_desc: 'Products you want to buy',
      messages: 'Messages',
      messages_desc: 'Chat with sellers',
      profile_settings: 'Profile Settings',
      profile_settings_desc: 'Manage your account',
      notifications: 'Notifications',
      notifications_desc: 'View your notifications',
      new: 'New',
      recent_activity: 'Recent Activity',
      order_delivered: 'Order Delivered',
      completed: 'Completed',
      processing: 'Processing',
      pending: 'Pending',
      days_ago: 'days ago'
    },
    
    // Footer
    footer: {
      about_us: 'About Us',
      contact_us: 'Contact Us',
      terms: 'Terms & Conditions',
      privacy: 'Privacy Policy',
      help: 'Help Center',
      follow_us: 'Follow Us',
      all_rights_reserved: 'All rights reserved'
    }
  },
  
  om: {
    // Navigation
    nav: {
      home: 'Mana',
      products: 'Oomishaalee',
      auctions: 'Gurgurtaa',
      live_shopping: 'Daldalaa Kallattiin',
      about: 'Waa\'ee Keenya',
      contact: 'Nu Quunnamaa',
      cart: 'Qaruuraa',
      login: 'Seeni',
      register: 'Galmaa\'i',
      logout: 'Ba\'i',
      my_account: 'Akkaawuntii Koo',
      dashboard: 'Gabatee',
      orders: 'Ajajawwan',
      messages: 'Ergaawwan',
      notifications: 'Beeksisa',
      profile: 'Eenyummaa',
      admin: 'Bulchaa',
      delivery: 'Geejjiba',
      add_product: 'Oomisha Ida\'i'
    },
    
    // Common
    common: {
      welcome: 'Baga Nagaan Dhuftan',
      search: 'Barbaadi',
      filter: 'Filannoo',
      sort: 'Tartiiba',
      save: 'Olkaa\'i',
      cancel: 'Dhiisi',
      delete: 'Haqi',
      edit: 'Sirreessi',
      view: 'Ilaali',
      loading: 'Fe\'aa jira...',
      error: 'Dogongora',
      success: 'Milkaa\'ina',
      yes: 'Eeyyee',
      no: 'Lakki',
      ok: 'Tole',
      close: 'Cufi',
      checkout: 'Kaffalii',
      delivery_info: 'Odeeffannoo Geejjibaa',
      order_summary: 'Cuunfaa Ajajaa',
      place_order: 'Ajaja Kaa\'i',
      processing: 'Hojjetamaa jira...'
    },
    
    // Products
    products: {
      title: 'Oomishaalee',
      all_products: 'Oomishaalee Hunda',
      search_products: 'Oomishaalee Barbaadi',
      search_placeholder: 'Oomishaalee barbaadi...',
      category: 'Ramaddii',
      all_categories: 'Ramaddii Hunda',
      condition: 'Haala',
      all_conditions: 'Haala Hunda',
      price_range: 'Gatii',
      sort_by: 'Tartiiba',
      newest: 'Haaraa',
      newest_first: 'Haaraa Jalqabaa',
      price_low: 'Gatii: Gadii gara Olii',
      price_low_high: 'Gatii: Gadii gara Olii',
      price_high: 'Gatii: Olii gara Gadii',
      price_high_low: 'Gatii: Olii gara Gadii',
      popular: 'Jaallatamaa',
      most_popular: 'Baay\'ee Jaallatamaa',
      highest_rated: 'Sadarkaa Olaanaa',
      in_stock: 'Jira',
      out_of_stock: 'Hin Jiru',
      add_to_cart: 'Gara Qaruuraa Ida\'i',
      adding: 'Ida\'aa jira...',
      view_details: 'Bal\'ina Ilaali',
      price: 'Gatii',
      rating: 'Sadarkaa',
      reviews: 'Yaada',
      sold: 'Gurgurtee',
      new: 'HAARAA',
      added_to_cart: 'qaruuraa keessa galeera!',
      please_login: 'Meeshaa qaruuraa keessa galchuuf seeni',
      session_expired: 'Yeroon xumurameera. Irra deebi\'ii seeni',
      product_not_found: 'Oomishaan hin argamne',
      failed_add_cart: 'Qaruuraa keessa galchuun hin milkoofne. Irra deebi\'ii yaali'
    },
    
    // Auth
    auth: {
      login_title: 'Akkaawuntii Keetti Seeni',
      register_title: 'Akkaawuntii Haaraa Uumi',
      email: 'Imeelii',
      password: 'Jecha Icciitii',
      confirm_password: 'Jecha Icciitii Mirkaneessi',
      full_name: 'Maqaa Guutuu',
      phone_number: 'Lakkoofsa Bilbilaa',
      preferred_language: 'Afaan Filatamaa',
      i_want_to: 'Barbaada',
      buy_products: 'Oomishaalee Bitaa',
      sell_products: 'Oomishaalee Gurguraa',
      remember_me: 'Na yaadadhu',
      forgot_password: 'Jecha icciitii irraanfatte?',
      sign_in: 'Seeni',
      create_account: 'Akkaawuntii Uumi',
      already_have_account: 'Dura akkaawuntii qabdaa?',
      dont_have_account: 'Akkaawuntii hin qabdu?',
      login_here: 'Asitti seeni',
      create_one: 'Uumi',
      fill_test_credentials: 'Ragaa Qorannoo Guuti',
      demo_account: 'Akkaawuntii Qorannoo'
    },
    
    // Cart & Checkout
    cart: {
      title: 'Qaruuraa Bittaa',
      empty: 'Qaruuraan kee duwwaa dha',
      continue_shopping: 'Bittaa Itti Fufi',
      subtotal: 'Ida\'ama Xiqqaa',
      total: 'Walii Galaa',
      checkout: 'Kaffalii Gara',
      remove: 'Haqi',
      quantity: 'Hamma',
      update: 'Haaromsi'
    },
    
    // Dashboard
    dashboard: {
      welcome: 'Baga Deebittan',
      subtitle: 'Akkaawuntii keetti wanti mul\'atu kanaa dha',
      my_orders: 'Ajaja Koo',
      my_orders_desc: 'Ajaja kee ilaali fi hordofi',
      shopping_cart: 'Qaruuraa Bittaa',
      shopping_cart_desc: 'Meeshaalee qaruuraa kee keessa jiran ilaali',
      wishlist: 'Fedhii',
      wishlist_desc: 'Oomishaalee bituu barbaaddu',
      messages: 'Ergaa',
      messages_desc: 'Gurgurattoota wajjin haasa\'a',
      profile_settings: 'Qindaa\'ina Profaayilii',
      profile_settings_desc: 'Akkaawuntii kee bulchi',
      notifications: 'Beeksisa',
      notifications_desc: 'Beeksisa kee ilaali',
      new: 'Haaraa',
      recent_activity: 'Sochiiwwan Dhiyoo',
      order_delivered: 'Ajajni Geessee Jira',
      completed: 'Xumurame',
      processing: 'Hojjetamaa Jira',
      pending: 'Eegaa Jira',
      days_ago: 'guyyoota dura'
    },
    
    // Footer
    footer: {
      about_us: 'Waa\'ee Keenya',
      contact_us: 'Nu Quunnamaa',
      terms: 'Haala fi Dambii',
      privacy: 'Iccitii Eegumsa',
      help: 'Gargaarsa',
      follow_us: 'Nu Hordofi',
      all_rights_reserved: 'Mirgi hundi kan eegameedha'
    }
  },
  
  am: {
    // Navigation
    nav: {
      home: 'መነሻ',
      products: 'ምርቶች',
      auctions: 'ጨረታ',
      live_shopping: 'የቀጥታ ግብይት',
      about: 'ስለ እኛ',
      contact: 'አግኙን',
      cart: 'ጋሪ',
      login: 'ግባ',
      register: 'ተመዝገብ',
      logout: 'ውጣ',
      my_account: 'መለያዬ',
      dashboard: 'ዳሽቦርድ',
      orders: 'ትዕዛዞች',
      messages: 'መልዕክቶች',
      notifications: 'ማሳወቂያዎች',
      profile: 'መገለጫ',
      admin: 'አስተዳዳሪ',
      delivery: 'ማድረሻ',
      add_product: 'ምርት ጨምር'
    },
    
    // Common
    common: {
      welcome: 'እንኳን ደህና መጡ',
      search: 'ፈልግ',
      filter: 'አጣራ',
      sort: 'ደርድር',
      save: 'አስቀምጥ',
      cancel: 'ሰርዝ',
      delete: 'ሰርዝ',
      edit: 'አስተካክል',
      view: 'ተመልከት',
      loading: 'በመጫን ላይ...',
      error: 'ስህተት',
      success: 'ተሳክቷል',
      yes: 'አዎ',
      no: 'አይ',
      ok: 'እሺ',
      close: 'ዝጋ',
      checkout: 'ወደ ክፍያ',
      delivery_info: 'የማድረሻ መረጃ',
      order_summary: 'የትዕዛዝ ማጠቃለያ',
      place_order: 'ትዕዛዝ ይስጡ',
      processing: 'በሂደት ላይ...'
    },
    
    // Products
    products: {
      title: 'ምርቶች',
      all_products: 'ሁሉም ምርቶች',
      search_products: 'ምርቶችን ፈልግ',
      search_placeholder: 'ምርቶችን ይፈልጉ...',
      category: 'ምድብ',
      all_categories: 'ሁሉም ምድቦች',
      condition: 'ሁኔታ',
      all_conditions: 'ሁሉም ሁኔታዎች',
      price_range: 'የዋጋ ክልል',
      sort_by: 'ደርድር በ',
      newest: 'አዲስ መጀመሪያ',
      newest_first: 'አዲስ መጀመሪያ',
      price_low: 'ዋጋ: ዝቅተኛ ወደ ከፍተኛ',
      price_low_high: 'ዋጋ: ዝቅተኛ ወደ ከፍተኛ',
      price_high: 'ዋጋ: ከፍተኛ ወደ ዝቅተኛ',
      price_high_low: 'ዋጋ: ከፍተኛ ወደ ዝቅተኛ',
      popular: 'በጣም ተወዳጅ',
      most_popular: 'በጣም ተወዳጅ',
      highest_rated: 'ከፍተኛ ደረጃ',
      in_stock: 'በአቅርቦት ላይ',
      out_of_stock: 'ከአቅርቦት ውጭ',
      add_to_cart: 'ወደ ጋሪ ጨምር',
      adding: 'በመጨመር ላይ...',
      view_details: 'ዝርዝር ይመልከቱ',
      price: 'ዋጋ',
      rating: 'ደረጃ',
      reviews: 'ግምገማዎች',
      sold: 'ተሽጧል',
      new: 'አዲስ',
      added_to_cart: 'ወደ ጋሪ ተጨምሯል!',
      please_login: 'ዕቃዎችን ወደ ጋሪ ለመጨመር እባክዎ ይግቡ',
      session_expired: 'ክፍለ ጊዜ አልቋል። እባክዎ እንደገና ይግቡ',
      product_not_found: 'ምርት አልተገኘም',
      failed_add_cart: 'ወደ ጋሪ መጨመር አልተሳካም። እባክዎ እንደገና ይሞክሩ'
    },
    
    // Auth
    auth: {
      login_title: 'ወደ መለያዎ ይግቡ',
      register_title: 'መለያ ይፍጠሩ',
      email: 'ኢሜይል',
      password: 'የይለፍ ቃል',
      confirm_password: 'የይለፍ ቃል አረጋግጥ',
      full_name: 'ሙሉ ስም',
      phone_number: 'ስልክ ቁጥር',
      preferred_language: 'የሚመረጥ ቋንቋ',
      i_want_to: 'እፈልጋለሁ',
      buy_products: 'ምርቶችን ግዛ',
      sell_products: 'ምርቶችን ሽጥ',
      remember_me: 'አስታውሰኝ',
      forgot_password: 'የይለፍ ቃል ረሱ?',
      sign_in: 'ግባ',
      create_account: 'መለያ ፍጠር',
      already_have_account: 'መለያ አለዎት?',
      dont_have_account: 'መለያ የለዎትም?',
      login_here: 'እዚህ ይግቡ',
      create_one: 'ፍጠር',
      fill_test_credentials: 'የሙከራ መረጃ ይሙሉ',
      demo_account: 'የሙከራ መለያ'
    },
    
    // Cart & Checkout
    cart: {
      title: 'የግዢ ጋሪ',
      empty: 'ጋሪዎ ባዶ ነው',
      continue_shopping: 'ግብይትን ቀጥል',
      subtotal: 'ንዑስ ድምር',
      total: 'ጠቅላላ',
      checkout: 'ወደ ክፍያ',
      remove: 'አስወግድ',
      quantity: 'ብዛት',
      update: 'አዘምን'
    },
    
    // Dashboard
    dashboard: {
      welcome: 'እንኳን ደህና መጡ',
      subtitle: 'በመለያዎ ላይ የሚከሰተው ነገር ይህ ነው',
      my_orders: 'ትዕዛዞቼ',
      my_orders_desc: 'ትዕዛዞችዎን ይመልከቱ እና ይከታተሉ',
      shopping_cart: 'የግዢ ጋሪ',
      shopping_cart_desc: 'በጋሪዎ ውስጥ ያሉ ዕቃዎች ይመልከቱ',
      wishlist: 'የምኞት ዝርዝር',
      wishlist_desc: 'መግዛት የሚፈልጉዋቸው ምርቶች',
      messages: 'መልዕክቶች',
      messages_desc: 'ከሻጮች ጋር ይወያዩ',
      profile_settings: 'የመገለጫ ቅንብሮች',
      profile_settings_desc: 'መለያዎን ያስተዳድሩ',
      notifications: 'ማሳወቂያዎች',
      notifications_desc: 'ማሳወቂያዎችዎን ይመልከቱ',
      new: 'አዲስ',
      recent_activity: 'የቅርብ ጊዜ እንቅስቃሴ',
      order_delivered: 'ትዕዛዝ ደርሷል',
      completed: 'ተጠናቋል',
      processing: 'በሂደት ላይ',
      pending: 'በመጠባበቅ ላይ',
      days_ago: 'ቀናት በፊት'
    },
    
    // Footer
    footer: {
      about_us: 'ስለ እኛ',
      contact_us: 'አግኙን',
      terms: 'ውሎች እና ሁኔታዎች',
      privacy: 'የግላዊነት ፖሊሲ',
      help: 'እገዛ',
      follow_us: 'ተከተሉን',
      all_rights_reserved: 'ሁሉም መብቶች የተጠበቁ ናቸው'
    }
  }
}

export function LanguageProvider({ children }) {
  const [language, setLanguage] = useState('en')

  useEffect(() => {
    // Load saved language from localStorage
    const savedLang = localStorage.getItem('language') || 'en'
    setLanguage(savedLang)
    document.documentElement.lang = savedLang
  }, [])

  const changeLanguage = (lang) => {
    setLanguage(lang)
    localStorage.setItem('language', lang)
    document.documentElement.lang = lang
  }

  const t = (key) => {
    const keys = key.split('.')
    let value = translations[language]

    for (const k of keys) {
      value = value?.[k]
    }

    if (value !== undefined) return value

    let fallback = translations.en
    for (const k of keys) {
      fallback = fallback?.[k]
    }

    return fallback || key
  }

  const value = {
    language,
    changeLanguage,
    t,
    languages: [
      { code: 'en', name: 'English', nativeName: 'English', flag: '🇬🇧' },
      { code: 'om', name: 'Oromoo', nativeName: 'Afaan Oromoo', flag: '🇪🇹' },
      { code: 'am', name: 'Amharic', nativeName: 'አማርኛ', flag: '🇪🇹' }
    ]
  }

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  )
}

export function useLanguage() {
  const context = useContext(LanguageContext)
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider')
  }
  return context
}
