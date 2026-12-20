import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useLanguage } from '../contexts/LanguageContext'
import productService, { getProductImageUrl, getLocalizedProductField } from '../services/productService'
import categoryService from '../services/categoryService'
import cartService from '../services/cartService'
import wishlistService from '../services/wishlistService'
import Loader from '../components/Loader'

const PAGE_SIZE = 12

function Products() {
  const { t, language } = useLanguage()
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [initialLoading, setInitialLoading] = useState(true)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [addingToCart, setAddingToCart] = useState({})
  const [failedImages, setFailedImages] = useState({})
  const [viewMode, setViewMode] = useState('grid') // grid, list
  const [showFilters, setShowFilters] = useState(true)
  const [cartNotification, setCartNotification] = useState(null)
  const [wishlistIds, setWishlistIds] = useState(() => new Set(
    JSON.parse(localStorage.getItem('wishlistIds') || '[]').map(Number)
  ))
  const [currentPage, setCurrentPage] = useState(1)
  const [filters, setFilters] = useState({
    search: '',
    category: '',
    condition: '',
    sortBy: 'newest',
    minPrice: '',
    maxPrice: '',
    inStock: false,
    saleOnly: false
  })
  const [debouncedFilters, setDebouncedFilters] = useState(filters)

  useEffect(() => {
    categoryService.getCategoryOptions().then(setCategories)
    if (localStorage.getItem('token')) {
      wishlistService.list()
        .then((result) => {
          const ids = new Set((result.products || []).map((item) => Number(item.ProductID)))
          setWishlistIds(ids)
          localStorage.setItem('wishlistIds', JSON.stringify([...ids]))
        })
        .catch(() => {})
    }
  }, [language])

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedFilters((prev) => {
        if (JSON.stringify(prev) === JSON.stringify(filters)) return prev
        setCurrentPage(1)
        return filters
      })
    }, 300)
    return () => clearTimeout(timer)
  }, [filters])

  useEffect(() => {
    fetchProducts(debouncedFilters)
  }, [debouncedFilters])

  const fetchProducts = async (activeFilters = debouncedFilters) => {
    try {
      setLoading(true)
      const response = await productService.getAllProducts(activeFilters)
      setProducts(response.products || [])
      setError('')
    } catch (err) {
      console.error('Error fetching products:', err)
      const detail = err.response?.data?.message || err.response?.data?.error || err.message
      setError(`Failed to load products${detail ? `: ${detail}` : '. Please try again.'}`)
    } finally {
      setLoading(false)
      setInitialLoading(false)
    }
  }

  const handleAddToCart = async (productId, productName) => {
    // Check if user is logged in
    const token = localStorage.getItem('token')
    if (!token) {
      setCartNotification(`❌ ${t('products.please_login')}`)
      setTimeout(() => {
        setCartNotification(null)
        window.location.href = '/login?redirect=/products'
      }, 1200)
      return
    }

    try {
      setAddingToCart((prev) => ({ ...prev, [productId]: true }))
      await cartService.addToCart({
        productId: productId,
        quantity: 1
      })
      
      // Show success notification
      setCartNotification(`✅ ${productName} ${t('products.added_to_cart')}`)
      setTimeout(() => setCartNotification(null), 3000)
    } catch (err) {
      console.error('Error adding to cart:', err)
      
      // Handle different error types
      if (err.response?.status === 401) {
        setCartNotification(`❌ ${t('products.session_expired')}`)
        setTimeout(() => {
          setCartNotification(null)
          window.location.href = '/login'
        }, 2000)
      } else if (err.response?.status === 404) {
        setCartNotification(`❌ ${t('products.product_not_found')}`)
        setTimeout(() => setCartNotification(null), 3000)
      } else {
        const msg = err.response?.data?.message || err.response?.data?.error || t('products.failed_add_cart')
        setCartNotification(`❌ ${msg}`)
        setTimeout(() => setCartNotification(null), 3000)
      }
    } finally {
      setAddingToCart((prev) => ({ ...prev, [productId]: false }))
    }
  }

  const toggleWishlist = async (productId) => {
    if (!localStorage.getItem('token')) {
      setCartNotification('❌ Please login to use your wishlist')
      setTimeout(() => setCartNotification(null), 3000)
      return
    }

    const isSaved = wishlistIds.has(productId)
    try {
      if (isSaved) {
        await wishlistService.remove(productId)
      } else {
        await wishlistService.add(productId)
      }
      const next = new Set(wishlistIds)
      if (isSaved) next.delete(productId)
      else next.add(productId)
      setWishlistIds(next)
      localStorage.setItem('wishlistIds', JSON.stringify([...next]))
      setCartNotification(isSaved ? 'Removed from wishlist' : '✅ Added to wishlist')
      setTimeout(() => setCartNotification(null), 2500)
    } catch (err) {
      setCartNotification(`❌ ${err.response?.data?.error || 'Could not update wishlist'}`)
      setTimeout(() => setCartNotification(null), 3000)
    }
  }

  const handleSearchChange = (e) => {
    setFilters({ ...filters, search: e.target.value })
  }

  const handleSortChange = (e) => {
    setFilters({ ...filters, sortBy: e.target.value })
  }

  const handleCategoryChange = (e) => {
    const category = e.target.value
    setFilters((previous) => ({ ...previous, category }))
    setCurrentPage(1)
    setDebouncedFilters((previous) => ({ ...previous, category }))
  }

  const clearFilters = () => {
    const empty = {
      search: '',
      category: '',
      condition: '',
      sortBy: 'newest',
      minPrice: '',
      maxPrice: '',
      inStock: false,
      saleOnly: false
    }
    setFilters(empty)
    setDebouncedFilters(empty)
    setCurrentPage(1)
  }

  const totalPages = Math.max(1, Math.ceil(products.length / PAGE_SIZE))
  const safePage = Math.min(currentPage, totalPages)
  const paginatedProducts = products.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  if (initialLoading) {
    return <Loader />
  }

  return (
    <div className="products-page" style={{ padding: '2rem 0', backgroundColor: '#f9fafb', minHeight: '100vh' }}>
      <div className="container">
        {/* Cart Notification */}
        {cartNotification && (
          <div style={{
            position: 'fixed',
            top: '100px',
            right: '20px',
            backgroundColor: cartNotification.includes('❌') ? '#ef4444' : '#10b981',
            color: 'white',
            padding: '1.25rem 2rem',
            borderRadius: 'var(--radius-lg)',
            boxShadow: '0 10px 30px rgba(0,0,0,0.3)',
            zIndex: 1000,
            animation: 'slideInRight 0.4s ease-out',
            fontWeight: '600',
            fontSize: '1rem',
            maxWidth: '400px'
          }}>
            {cartNotification}
          </div>
        )}

        {/* Hero Section */}
        <div style={{
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          padding: '3rem 2rem',
          borderRadius: 'var(--radius-xl)',
          marginBottom: '2rem',
          color: 'white',
          position: 'relative',
          overflow: 'hidden',
          boxShadow: '0 20px 60px rgba(102, 126, 234, 0.3)'
        }}>
          <div style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'radial-gradient(circle at 70% 30%, rgba(255,255,255,0.1) 0%, transparent 50%)',
            animation: 'pulse 4s ease-in-out infinite'
          }}></div>
          
          <div style={{ position: 'relative', zIndex: 1 }}>
            <h1 style={{ fontSize: '3rem', marginBottom: '0.75rem', textShadow: '2px 2px 4px rgba(0,0,0,0.2)' }}>
              🛍️ Discover Amazing Products
            </h1>
            <p style={{ fontSize: '1.2rem', opacity: 0.95, marginBottom: '1.5rem' }}>
              Shop from thousands of local sellers • Fast delivery • Secure payments
            </p>
            
            {/* Quick Stats */}
            <div style={{
              display: 'flex',
              gap: '2rem',
              flexWrap: 'wrap',
              marginTop: '1.5rem'
            }}>
              <div>
                <div style={{ fontSize: '1.8rem', fontWeight: '700' }}>{products.length}+</div>
                <div style={{ fontSize: '0.9rem', opacity: 0.9 }}>Products</div>
              </div>
              <div>
                <div style={{ fontSize: '1.8rem', fontWeight: '700' }}>{categories.length}</div>
                <div style={{ fontSize: '0.9rem', opacity: 0.9 }}>Categories</div>
              </div>
              <div>
                <div style={{ fontSize: '1.8rem', fontWeight: '700' }}>100%</div>
                <div style={{ fontSize: '0.9rem', opacity: 0.9 }}>Secure</div>
              </div>
            </div>
          </div>
        </div>

        {/* Filter Toggle Button (Mobile) */}
        <button
          onClick={() => setShowFilters(!showFilters)}
          style={{
            display: 'none',
            width: '100%',
            padding: '1rem',
            marginBottom: '1rem',
            backgroundColor: 'white',
            borderRadius: 'var(--radius-md)',
            boxShadow: 'var(--shadow-sm)',
            fontWeight: '600'
          }}
          className="mobile-filter-toggle"
        >
          {showFilters ? '🔼 Hide Filters' : '🔽 Show Filters'}
        </button>

        {/* Filters Section */}
        {showFilters && (
          <div className="filters-section animate-fade-in" style={{
            backgroundColor: 'white',
            padding: '1.5rem',
            borderRadius: 'var(--radius-lg)',
            marginBottom: '2rem',
            boxShadow: 'var(--shadow-md)',
            border: '2px solid var(--gray-100)'
          }}>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '1.5rem'
            }}>
              <h3 style={{ fontSize: '1.3rem', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                🎯 Refine Your Search
              </h3>
              <button
                onClick={clearFilters}
                className="outline"
                style={{ padding: '0.5rem 1.25rem', fontSize: '0.9rem' }}
              >
                🔄 Reset All
              </button>
            </div>

            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '1.25rem' }}>
              <button
                type="button"
                onClick={() => handleCategoryChange({ target: { value: '' } })}
                className={filters.category === '' ? '' : 'outline'}
                style={{ padding: '0.55rem 1rem' }}
              >
                All
              </button>
              {categories.map((category) => (
                <button
                  type="button"
                  key={`chip-${category.id}`}
                  onClick={() => handleCategoryChange({ target: { value: String(category.id) } })}
                  className={String(filters.category) === String(category.id) ? '' : 'outline'}
                  style={{ padding: '0.55rem 1rem' }}
                >
                  {category.name}
                </button>
              ))}
            </div>

            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: '1.25rem'
            }}>
              {/* Search */}
              <div>
                <label style={{
                  display: 'block',
                  marginBottom: '0.6rem',
                  fontWeight: '600',
                  fontSize: '0.95rem',
                  color: 'var(--text-primary)'
                }}>
                  🔍 {t('products.search_products')}
                </label>
                <input
                  type="search"
                  placeholder={t('products.search_placeholder')}
                  value={filters.search}
                  onChange={handleSearchChange}
                  style={{
                    width: '100%',
                    padding: '0.75rem 1rem',
                    borderRadius: 'var(--radius-md)',
                    border: '2px solid var(--gray-300)',
                    fontSize: '1rem',
                    transition: 'all 0.3s ease'
                  }}
                  onFocus={(e) => e.target.style.borderColor = 'var(--primary)'}
                  onBlur={(e) => e.target.style.borderColor = 'var(--gray-300)'}
                />
              </div>

              {/* Category */}
              <div>
                <label style={{
                  display: 'block',
                  marginBottom: '0.6rem',
                  fontWeight: '600',
                  fontSize: '0.95rem',
                  color: 'var(--text-primary)'
                }}>
                  📂 {t('products.category')}
                </label>
                <select
                  value={filters.category}
                  onChange={handleCategoryChange}
                  style={{
                    width: '100%',
                    padding: '0.75rem 1rem',
                    borderRadius: 'var(--radius-md)',
                    border: '2px solid var(--gray-300)',
                    fontSize: '1rem'
                  }}
                >
                  <option value="">{t('products.all_categories')}</option>
                  {categories.map(cat => (
                    <option key={cat.id} value={cat.id}>{cat.name}</option>
                  ))}
                </select>
              </div>

              {/* Condition */}
              <div>
                <label style={{
                  display: 'block',
                  marginBottom: '0.6rem',
                  fontWeight: '600',
                  fontSize: '0.95rem',
                  color: 'var(--text-primary)'
                }}>
                  🏷️ {t('products.condition')}
                </label>
                <select
                  value={filters.condition}
                  onChange={(e) => setFilters({ ...filters, condition: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.75rem 1rem',
                    borderRadius: 'var(--radius-md)',
                    border: '2px solid var(--gray-300)',
                    fontSize: '1rem'
                  }}
                >
                  <option value="">{t('products.all_conditions')}</option>
                  <option value="New">New</option>
                  <option value="Like New">Like New</option>
                  <option value="Used - Excellent">Used - Excellent</option>
                  <option value="Used - Good">Used - Good</option>
                  <option value="Used - Fair">Used - Fair</option>
                </select>
              </div>

              {/* Sort By */}
              <div>
                <label style={{
                  display: 'block',
                  marginBottom: '0.6rem',
                  fontWeight: '600',
                  fontSize: '0.95rem',
                  color: 'var(--text-primary)'
                }}>
                  ⚡ {t('products.sort_by')}
                </label>
                <select
                  value={filters.sortBy}
                  onChange={handleSortChange}
                  style={{
                    width: '100%',
                    padding: '0.75rem 1rem',
                    borderRadius: 'var(--radius-md)',
                    border: '2px solid var(--gray-300)',
                    fontSize: '1rem'
                  }}
                >
                  <option value="newest">🆕 {t('products.newest_first')}</option>
                  <option value="price-low">💰 {t('products.price_low_high')}</option>
                  <option value="price-high">💎 {t('products.price_high_low')}</option>
                  <option value="popular">🔥 {t('products.most_popular')}</option>
                  <option value="rating">⭐ {t('products.highest_rated')}</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '0.6rem', fontWeight: '600' }}>
                  ✓ Availability
                </label>
                <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', minHeight: '44px', alignItems: 'center' }}>
                  <label style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                    <input
                      type="checkbox"
                      checked={filters.inStock}
                      onChange={(e) => setFilters({ ...filters, inStock: e.target.checked })}
                    />
                    In stock only
                  </label>
                  <label style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                    <input
                      type="checkbox"
                      checked={filters.saleOnly}
                      onChange={(e) => setFilters({ ...filters, saleOnly: e.target.checked })}
                    />
                    On sale
                  </label>
                </div>
              </div>

              {/* Price Range */}
              <div>
                <label style={{
                  display: 'block',
                  marginBottom: '0.6rem',
                  fontWeight: '600',
                  fontSize: '0.95rem',
                  color: 'var(--text-primary)'
                }}>
                  💰 Price Range (ETB)
                </label>
                <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                  <input
                    type="number"
                    placeholder="Min"
                    value={filters.minPrice}
                    onChange={(e) => setFilters({ ...filters, minPrice: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '0.75rem 1rem',
                      borderRadius: 'var(--radius-md)',
                      border: '2px solid var(--gray-300)',
                      fontSize: '1rem'
                    }}
                  />
                  <span style={{ fontWeight: '600', color: 'var(--text-secondary)' }}>—</span>
                  <input
                    type="number"
                    placeholder="Max"
                    value={filters.maxPrice}
                    onChange={(e) => setFilters({ ...filters, maxPrice: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '0.75rem 1rem',
                      borderRadius: 'var(--radius-md)',
                      border: '2px solid var(--gray-300)',
                      fontSize: '1rem'
                    }}
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="alert error" style={{ marginBottom: '2rem' }}>{error}</div>
        )}

        {/* Results Info */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '2rem',
          padding: '1.25rem 1.5rem',
          backgroundColor: 'white',
          borderRadius: 'var(--radius-lg)',
          boxShadow: 'var(--shadow-md)',
          flexWrap: 'wrap',
          gap: '1rem'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
            <span style={{ fontWeight: '700', fontSize: '1.2rem', color: 'var(--primary)' }}>
              📦 {products.length} Products
            </span>
            {loading && (
              <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', fontWeight: '600' }}>
                Updating...
              </span>
            )}
            {filters.category && (
              <span style={{
                backgroundColor: 'var(--primary)',
                color: 'white',
                padding: '0.4rem 1rem',
                borderRadius: 'var(--radius-full)',
                fontSize: '0.9rem',
                fontWeight: '600'
              }}>
                {categories.find(c => String(c.id) === String(filters.category))?.name}
              </span>
            )}
          </div>
          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
            <span style={{ fontSize: '0.9rem', fontWeight: '600', color: 'var(--text-secondary)' }}>View:</span>
            <button
              className={viewMode === 'grid' ? '' : 'outline'}
              onClick={() => setViewMode('grid')}
              style={{
                padding: '0.6rem 1rem',
                fontSize: '1rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
                transition: 'all 0.3s ease'
              }}
              title="Grid View"
            >
              🔲 Grid
            </button>
            <button
              className={viewMode === 'list' ? '' : 'outline'}
              onClick={() => setViewMode('list')}
              style={{
                padding: '0.6rem 1rem',
                fontSize: '1rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
                transition: 'all 0.3s ease'
              }}
              title="List View"
            >
              📄 List
            </button>
          </div>
        </div>

        {/* Products Grid/List */}
        {products.length === 0 ? (
          <div className="card animate-fade-in" style={{
            textAlign: 'center',
            padding: '5rem 2rem',
            backgroundColor: 'white',
            boxShadow: 'var(--shadow-md)'
          }}>
            <div style={{ fontSize: '6rem', marginBottom: '1.5rem', animation: 'bounce 2s infinite' }}>📦</div>
            <h2 style={{ marginBottom: '0.75rem', fontSize: '2rem' }}>No Products Found</h2>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem', fontSize: '1.1rem' }}>
              Try adjusting your search or filters to find what you&apos;re looking for
            </p>
            <button onClick={clearFilters} style={{ padding: '1rem 2.5rem', fontSize: '1.1rem' }}>
              🔄 Clear All Filters
            </button>
          </div>
        ) : (
          <div
            className="products-grid"
            style={{
              display: viewMode === 'grid' ? 'grid' : 'flex',
              gridTemplateColumns: viewMode === 'grid' ? 'repeat(auto-fill, minmax(280px, 1fr))' : '1fr',
              flexDirection: viewMode === 'list' ? 'column' : 'row',
              gap: viewMode === 'grid' ? '2rem' : '1.5rem'
            }}
          >
            {paginatedProducts.map((product, index) => {
              const imageUrl = getProductImageUrl(product.ImageURL)
              const showImage = Boolean(imageUrl && !failedImages[product.ProductID])
              const productName = getLocalizedProductField(product, 'ProductName', language)
              const productDescription = getLocalizedProductField(product, 'Description', language)

              return (
              <div
                key={product.ProductID}
                className="product-card animate-fade-in"
                style={{
                  animationDelay: `${index * 0.05}s`,
                  display: viewMode === 'list' ? 'flex' : 'block',
                  gap: viewMode === 'list' ? '2rem' : '0',
                  backgroundColor: 'white',
                  borderRadius: 'var(--radius-lg)',
                  overflow: 'hidden',
                  boxShadow: 'var(--shadow-md)',
                  transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
                  cursor: 'pointer',
                  border: '2px solid transparent'
                }}
              >
                {/* Product Image */}
                <Link to={`/products/${product.ProductID}`} style={{ display: 'block' }}>
                  <div
                    className="product-image"
                    style={{
                      backgroundColor: 'var(--gray-200)',
                      height: viewMode === 'list' ? '200px' : '240px',
                      width: viewMode === 'list' ? '250px' : '100%',
                      flexShrink: 0,
                      borderRadius: viewMode === 'grid' ? 'var(--radius-md) var(--radius-md) 0 0' : 'var(--radius-md)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      position: 'relative',
                      overflow: 'hidden',
                      transition: 'transform 0.3s ease'
                    }}
                  >
                    {showImage ? (
                      <img
                        src={imageUrl}
                        alt={productName}
                        onError={() => setFailedImages((prev) => ({ ...prev, [product.ProductID]: true }))}
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover',
                          display: 'block'
                        }}
                      />
                    ) : (
                      <div style={{ fontSize: '5rem', filter: 'grayscale(100%)', opacity: 0.3 }}>📦</div>
                    )}
                    
                    <button
                      type="button"
                      aria-label={wishlistIds.has(product.ProductID) ? 'Remove from wishlist' : 'Add to wishlist'}
                      onClick={(event) => {
                        event.preventDefault()
                        event.stopPropagation()
                        toggleWishlist(product.ProductID)
                      }}
                      style={{
                        position: 'absolute',
                        top: '12px',
                        left: '12px',
                        width: '42px',
                        height: '42px',
                        borderRadius: '50%',
                        border: 'none',
                        backgroundColor: wishlistIds.has(product.ProductID) ? '#ef4444' : 'rgba(255,255,255,0.95)',
                        color: wishlistIds.has(product.ProductID) ? 'white' : '#ef4444',
                        fontSize: '1.25rem',
                        cursor: 'pointer',
                        zIndex: 3,
                        boxShadow: '0 4px 12px rgba(0,0,0,0.15)'
                      }}
                    >
                      {wishlistIds.has(product.ProductID) ? '♥' : '♡'}
                    </button>

                    {Number(product.DiscountPercentage || 0) > 0 && (
                      <div style={{
                        position: 'absolute',
                        bottom: '12px',
                        left: '12px',
                        backgroundColor: '#f59e0b',
                        color: 'white',
                        padding: '0.4rem 0.75rem',
                        borderRadius: 'var(--radius-full)',
                        fontWeight: '700',
                        zIndex: 2
                      }}>
                        -{Number(product.DiscountPercentage)}%
                      </div>
                    )}

                    {/* Hover Overlay */}
                    <div style={{
                      position: 'absolute',
                      inset: 0,
                      background: 'linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.6) 100%)',
                      opacity: 0,
                      transition: 'opacity 0.3s ease'
                    }} className="hover-overlay"></div>

                    {/* Stock Badge */}
                    {product.StockQuantity > 0 ? (
                      <div style={{
                        position: 'absolute',
                        top: '12px',
                        right: '12px',
                        backgroundColor: '#10b981',
                        color: 'white',
                        padding: '0.4rem 0.9rem',
                        borderRadius: 'var(--radius-full)',
                        fontSize: '0.8rem',
                        fontWeight: '700',
                        boxShadow: '0 4px 12px rgba(16, 185, 129, 0.4)',
                        zIndex: 2
                      }}>
                        ✓ In Stock
                      </div>
                    ) : (
                      <div style={{
                        position: 'absolute',
                        top: '12px',
                        right: '12px',
                        backgroundColor: '#ef4444',
                        color: 'white',
                        padding: '0.4rem 0.9rem',
                        borderRadius: 'var(--radius-full)',
                        fontSize: '0.8rem',
                        fontWeight: '700',
                        boxShadow: '0 4px 12px rgba(239, 68, 68, 0.4)',
                        zIndex: 2
                      }}>
                        ✕ Out of Stock
                      </div>
                    )}

                    {/* New Badge */}
                    {safePage === 1 && index < 3 && (
                      <div style={{
                        position: 'absolute',
                        top: '12px',
                        left: '12px',
                        background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
                        color: 'white',
                        padding: '0.4rem 0.9rem',
                        borderRadius: 'var(--radius-full)',
                        fontSize: '0.75rem',
                        fontWeight: '700',
                        boxShadow: '0 4px 12px rgba(245, 158, 11, 0.4)',
                        zIndex: 2
                      }}>
                        ✨ NEW
                      </div>
                    )}
                  </div>
                </Link>

                {/* Product Info */}
                <div className="product-info" style={{ padding: '1.5rem', flex: 1 }}>
                  <Link to={`/products/${product.ProductID}`} style={{ textDecoration: 'none', color: 'inherit' }}>
                    <h3 style={{
                      fontSize: '1.2rem',
                      fontWeight: '700',
                      marginBottom: '0.75rem',
                      color: 'var(--text-primary)',
                      lineHeight: '1.4',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                      transition: 'color 0.2s ease'
                    }}
                    className="product-title">
                      {productName}
                    </h3>
                  </Link>

                  <p style={{
                    color: 'var(--text-secondary)',
                    fontSize: '0.925rem',
                    marginBottom: '1rem',
                    display: '-webkit-box',
                    WebkitLineClamp: viewMode === 'list' ? 3 : 2,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden',
                    lineHeight: '1.6',
                    minHeight: viewMode === 'list' ? '0' : '48px'
                  }}>
                    {productDescription || 'No description available'}
                  </p>

                  {/* Rating and Reviews */}
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '1rem',
                    marginBottom: '1rem',
                    paddingBottom: '1rem',
                    borderBottom: '2px solid var(--gray-100)'
                  }}>
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.4rem',
                      backgroundColor: '#fef3c7',
                      padding: '0.4rem 0.8rem',
                      borderRadius: 'var(--radius-md)'
                    }}>
                      <span style={{ fontSize: '1.1rem' }}>⭐</span>
                      <span style={{ fontWeight: '700', fontSize: '0.95rem', color: '#92400e' }}>
                        {Number(product.Rating || 0).toFixed(1)}
                      </span>
                    </div>
                    <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                      ({product.ReviewCount || 0} reviews)
                    </span>
                    <span style={{ color: 'var(--text-secondary)' }}>•</span>
                    <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', fontWeight: '600' }}>
                      {product.StockQuantity || 0} left
                    </span>
                  </div>

                  {/* Price and Sold Count */}
                  <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: '1.25rem'
                  }}>
                    <div>
                      <div style={{
                        fontSize: '1.75rem',
                        fontWeight: '800',
                        color: 'var(--primary)',
                        lineHeight: '1'
                      }}>
                        {product.Price} ETB
                      </div>
                      {product.SoldCount > 0 && (
                        <div style={{
                          fontSize: '0.85rem',
                          color: 'var(--text-secondary)',
                          marginTop: '0.25rem'
                        }}>
                          🔥 {product.SoldCount} sold
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div style={{
                    display: 'flex',
                    gap: '0.75rem',
                    flexDirection: viewMode === 'list' ? 'row' : 'column'
                  }}>
                    <Link
                      to={`/products/${product.ProductID}`}
                      style={{ flex: viewMode === 'list' ? '1' : 'auto' }}
                    >
                      <button
                        className="outline"
                        style={{
                          width: '100%',
                          padding: '0.875rem 1.5rem',
                          fontWeight: '600',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '0.5rem',
                          transition: 'all 0.3s ease'
                        }}
                      >
                        👁️ {t('products.view_details')}
                      </button>
                    </Link>
                    <button
                      onClick={() => handleAddToCart(product.ProductID, productName)}
                      disabled={addingToCart[product.ProductID] || product.StockQuantity === 0}
                      style={{
                        flex: viewMode === 'list' ? '1' : 'auto',
                        padding: '0.875rem 1.5rem',
                        fontWeight: '700',
                        opacity: product.StockQuantity === 0 ? 0.5 : 1,
                        cursor: product.StockQuantity === 0 ? 'not-allowed' : 'pointer',
                        backgroundColor: addingToCart[product.ProductID] ? 'var(--success)' : 'var(--primary)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '0.5rem',
                        transition: 'all 0.3s ease'
                      }}
                    >
                      {addingToCart[product.ProductID] ? (
                        <>
                          <span className="spinner"></span> {t('products.adding')}
                        </>
                      ) : (
                        <>🛒 {t('products.add_to_cart')}</>
                      )}
                    </button>
                  </div>
                </div>
              </div>
              )
            })}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div style={{
            display: 'flex',
            justifyContent: 'center',
            gap: '0.75rem',
            marginTop: '4rem',
            paddingTop: '3rem',
            borderTop: '2px solid var(--gray-200)',
            flexWrap: 'wrap'
          }}>
            <button
              className="outline"
              disabled={safePage === 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              style={{ padding: '0.75rem 1.5rem', fontWeight: '600', opacity: safePage === 1 ? 0.5 : 1 }}
            >
              ← Previous
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
              <button
                key={pageNum}
                className={safePage === pageNum ? '' : 'outline'}
                onClick={() => setCurrentPage(pageNum)}
                style={{ padding: '0.75rem 1.5rem', fontWeight: safePage === pageNum ? '700' : '600' }}
              >
                {pageNum}
              </button>
            ))}
            <button
              className="outline"
              disabled={safePage === totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              style={{ padding: '0.75rem 1.5rem', fontWeight: '600', opacity: safePage === totalPages ? 0.5 : 1 }}
            >
              Next →
            </button>
          </div>
        )}
      </div>

      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.8; transform: scale(0.98); }
        }
        
        @keyframes bounce {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-15px); }
        }
        
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(20px) scale(0.95); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        
        @keyframes slideInRight {
          from { opacity: 0; transform: translateX(100px); }
          to { opacity: 1; transform: translateX(0); }
        }
        
        .animate-fade-in {
          animation: fadeIn 0.5s ease-out forwards;
          opacity: 0;
        }
        
        .product-card {
          position: relative;
        }
        
        .product-card:hover {
          transform: translateY(-8px) scale(1.02);
          box-shadow: 0 20px 40px rgba(0, 0, 0, 0.15);
          border-color: var(--primary);
        }
        
        .product-card:hover .product-image {
          transform: scale(1.05);
        }
        
        .product-card:hover .hover-overlay {
          opacity: 1;
        }
        
        .product-card:hover .product-title {
          color: var(--primary);
        }
        
        .spinner {
          display: inline-block;
          width: 14px;
          height: 14px;
          border: 2px solid rgba(255,255,255,0.3);
          border-top-color: white;
          border-radius: 50%;
          animation: spin 0.6s linear infinite;
        }
        
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
        
        button:hover:not(:disabled) {
          transform: translateY(-2px);
          box-shadow: 0 8px 20px rgba(0, 0, 0, 0.15);
        }
        
        button:active:not(:disabled) {
          transform: translateY(0);
        }
        
        input:focus, select:focus {
          outline: none;
          box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.1);
        }
        
        @media (max-width: 768px) {
          .mobile-filter-toggle {
            display: block !important;
          }
          
          .products-grid {
            grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)) !important;
          }
        }
      `}</style>
    </div>
  )
}

export default Products
