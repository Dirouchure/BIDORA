import { useState, useEffect, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useLanguage } from '../contexts/LanguageContext'
import authService from '../services/authService'
import productService, { getProductImageUrl, getLocalizedProductField } from '../services/productService'
import categoryService from '../services/categoryService'
import cartService from '../services/cartService'
import Loader from '../components/Loader'

const CONDITION_OPTIONS = ['New', 'Like New', 'Used - Excellent', 'Used - Good', 'Used - Fair']

function Dashboard() {
  const { t, language } = useLanguage()
  const isAuthenticated = authService.isAuthenticated()
  const [user, setUser] = useState(() => authService.getUser())

  const userId = user?.userId || user?.UserID || user?.user_id
  const userName = user?.fullName || user?.FullName || user?.email || 'User'
  const userRole = (user?.role || 'buyer').toLowerCase()
  const canManageProducts = userRole === 'seller' || userRole === 'admin'

  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [cartSummary, setCartSummary] = useState({ itemCount: 0, total: 0 })
  const [totalCatalogCount, setTotalCatalogCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [statusMessage, setStatusMessage] = useState('')

  const [searchQuery, setSearchQuery] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [failedImages, setFailedImages] = useState({})

  const [editingProduct, setEditingProduct] = useState(null)
  const [editForm, setEditForm] = useState({
    ProductName: '',
    ProductNameOromoo: '',
    Description: '',
    DescriptionOromoo: '',
    Price: '',
    StockQuantity: '',
    CategoryID: '',
    Condition: 'New',
    DiscountPercentage: '0',
    LowStockThreshold: '5',
    ImageFile: null
  })
  const [savingEdit, setSavingEdit] = useState(false)
  const [deletingId, setDeletingId] = useState(null)
  const [upgradingSeller, setUpgradingSeller] = useState(false)

  useEffect(() => {
    if (!isAuthenticated) {
      setLoading(false)
      return
    }
    loadDashboardData()
  }, [isAuthenticated, userId, userRole])

  const loadDashboardData = async () => {
    try {
      setLoading(true)
      setError('')

      const [meRes, catList, cartRes] = await Promise.all([
        authService.getCurrentUser().catch(() => null),
        categoryService.getCategoryOptions(),
        cartService.getCart().catch(() => null)
      ])
      setCategories(catList)

      const activeUser = meRes?.user || user
      if (meRes?.user) {
        setUser(meRes.user)
      }
      const activeRole = (activeUser?.role || 'buyer').toLowerCase()
      const activeUserId = activeUser?.userId || activeUser?.UserID || activeUser?.user_id

      if (cartRes?.cart) {
        setCartSummary({
          itemCount: cartRes.cart.itemCount ?? cartRes.cart.items?.length ?? 0,
          total: cartRes.cart.total ?? 0
        })
      }

      if (activeRole === 'admin') {
        const res = await productService.getAllProducts({ limit: 50 })
        const list = res.products || []
        setProducts(list)
        setTotalCatalogCount(list.length)
      } else if (activeRole === 'seller' && activeUserId) {
        const res = await productService.getSellerProducts()
        setProducts(res.products || [])
      } else {
        const res = await productService.getAllProducts()
        setTotalCatalogCount(res.total ?? res.products?.length ?? 0)
      }
    } catch (err) {
      console.error('Error loading dashboard:', err)
      setError(err.response?.data?.error || err.response?.data?.message || 'Failed to load dashboard data.')
    } finally {
      setLoading(false)
    }
  }

  const handleBecomeSeller = async () => {
    try {
      setUpgradingSeller(true)
      setError('')
      const res = await authService.becomeSeller()
      if (res.user) {
        setUser(res.user)
        setStatusMessage('✅ Your account is now a Seller account! You can add and manage products.')
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to switch to Seller account.')
    } finally {
      setUpgradingSeller(false)
    }
  }

  const categoryNameById = useMemo(() => {
    const map = new Map()
    categories.forEach((c) => map.set(String(c.id), c.name))
    return map
  }, [categories])

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return products.filter((p) => {
      if (categoryFilter && String(p.CategoryID) !== String(categoryFilter)) {
        return false
      }
      if (!q) return true
      const name = (p.ProductName || '').toLowerCase()
      const nameOm = (p.ProductNameOromoo || '').toLowerCase()
      const desc = (p.Description || '').toLowerCase()
      return name.includes(q) || nameOm.includes(q) || desc.includes(q)
    })
  }, [products, searchQuery, categoryFilter])

  const productStats = useMemo(() => {
    const total = products.length
    const inStock = products.filter((p) => Number(p.StockQuantity) > 0).length
    const outOfStock = total - inStock
    const totalSold = products.reduce((sum, p) => sum + Number(p.SoldCount || 0), 0)
    return { total, inStock, outOfStock, totalSold }
  }, [products])

  const openEditModal = (product) => {
    setError('')
    setStatusMessage('')
    setEditingProduct(product)
    setEditForm({
      ProductName: product.ProductName || '',
      ProductNameOromoo: product.ProductNameOromoo || '',
      Description: product.Description || '',
      DescriptionOromoo: product.DescriptionOromoo || '',
      Price: product.Price ?? '',
      StockQuantity: product.StockQuantity ?? 0,
      CategoryID: product.CategoryID ?? '',
      Condition: product.Condition || 'New',
      DiscountPercentage: product.DiscountPercentage ?? 0,
      LowStockThreshold: product.LowStockThreshold ?? 5,
      ImageFile: null
    })
  }

  const closeEditModal = () => {
    setEditingProduct(null)
    setSavingEdit(false)
  }

  const handleEditSubmit = async (e) => {
    e.preventDefault()
    if (!editingProduct) return

    if (!editForm.ProductName.trim() || Number(editForm.Price) <= 0 || parseInt(editForm.StockQuantity, 10) < 0) {
      setError('Please enter a valid product name, price (> 0), and stock quantity (>= 0).')
      return
    }

    try {
      setSavingEdit(true)
      setError('')

      const formData = new FormData()
      formData.append('ProductName', editForm.ProductName.trim())
      formData.append('ProductNameOromoo', (editForm.ProductNameOromoo || editForm.ProductName).trim())
      formData.append('Description', editForm.Description)
      formData.append('DescriptionOromoo', editForm.DescriptionOromoo || editForm.Description)
      formData.append('Price', editForm.Price)
      formData.append('StockQuantity', editForm.StockQuantity)
      if (editForm.CategoryID !== '') {
        formData.append('CategoryID', editForm.CategoryID)
      }
      formData.append('Condition', editForm.Condition)
      formData.append('DiscountPercentage', editForm.DiscountPercentage)
      formData.append('LowStockThreshold', editForm.LowStockThreshold)
      if (editForm.ImageFile) {
        formData.append('image', editForm.ImageFile)
      }

      await productService.updateProduct(editingProduct.ProductID, formData)
      setStatusMessage('✅ Product updated successfully!')
      closeEditModal()
      await loadDashboardData()
    } catch (err) {
      console.error('Error updating product:', err)
      setError(err.response?.data?.error || err.response?.data?.message || 'Failed to update product.')
    } finally {
      setSavingEdit(false)
    }
  }

  const handleDeleteProduct = async (product) => {
    const label = getLocalizedProductField(product, 'ProductName', language)
    if (!window.confirm(`Delete "${label}"? Buyers will no longer see this product.`)) {
      return
    }

    try {
      setDeletingId(product.ProductID)
      setError('')
      await productService.deleteProduct(product.ProductID)
      setProducts((prev) => prev.filter((p) => p.ProductID !== product.ProductID))
      setStatusMessage(`✅ "${label}" removed from active listings.`)
      await loadDashboardData()
    } catch (err) {
      console.error('Error deleting product:', err)
      setError(err.response?.data?.error || err.response?.data?.message || 'Failed to delete product.')
    } finally {
      setDeletingId(null)
    }
  }

  if (!isAuthenticated) {
    return (
      <div className="dashboard-page">
        <div className="container">
          <div className="card" style={{ textAlign: 'center', padding: '4rem 2rem', maxWidth: '600px', margin: '0 auto' }}>
            <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>🔒</div>
            <h2>Please Sign In</h2>
            <p style={{ marginBottom: '2rem' }}>
              Log in to view your dashboard and manage your products or cart.
            </p>
            <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
              <Link to="/login">
                <button>Sign In</button>
              </Link>
              <Link to="/products">
                <button className="outline">Browse Products</button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (loading) {
    return <Loader />
  }

  return (
    <div className="dashboard-page">
      <div className="container">
        {/* Header */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1rem',
          marginBottom: '2rem'
        }}>
          <div>
            <h1 style={{ marginBottom: '0.4rem' }}>
              {t('dashboard.welcome')}, {userName}! 👋
            </h1>
            <p style={{ color: 'var(--text-secondary)', marginBottom: 0 }}>
              {canManageProducts
                ? `Manage your ${userRole === 'admin' ? 'marketplace' : 'store'} products, pricing, and inventory`
                : t('dashboard.subtitle')}
              {' • '}
              <span className="badge primary" style={{ textTransform: 'capitalize' }}>{userRole}</span>
            </p>
          </div>
          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
            {canManageProducts && (
              <Link to="/add-product">
                <button>+ Add New Product</button>
              </Link>
            )}
            <Link to="/orders">
              <button className="outline">📦 Orders</button>
            </Link>
            <Link to="/messages">
              <button className="outline">💬 Messages</button>
            </Link>
            <Link to="/notifications">
              <button className="outline">🔔 Notifications</button>
            </Link>
            <Link to="/profile">
              <button className="outline">👤 Profile</button>
            </Link>
            {userRole === 'admin' && (
              <Link to="/admin">
                <button className="outline">🛡️ Admin Console</button>
              </Link>
            )}
            {userRole === 'delivery_provider' && (
              <Link to="/delivery">
                <button>🚚 Delivery Queue</button>
              </Link>
            )}
            <Link to="/products">
              <button className="outline">🛍️ Browse Store</button>
            </Link>
          </div>
        </div>

        {statusMessage && (
          <div className="alert success" style={{ marginBottom: '1.5rem' }}>
            {statusMessage}
          </div>
        )}

        {error && (
          <div className="alert error" style={{ marginBottom: '1.5rem' }}>
            {error}
          </div>
        )}

        {/* Summary Cards */}
        {canManageProducts ? (
          <div className="dashboard-grid" style={{ marginBottom: '2.5rem' }}>
            <div className="dashboard-card">
              <div style={{ fontSize: '2.2rem', marginBottom: '0.5rem' }}>📦</div>
              <h3>Total Products</h3>
              <p style={{ color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>Active product listings</p>
              <div style={{ fontSize: '2rem', fontWeight: '700', color: 'var(--primary)' }}>
                {productStats.total}
              </div>
            </div>

            <div className="dashboard-card">
              <div style={{ fontSize: '2.2rem', marginBottom: '0.5rem' }}>✅</div>
              <h3>In Stock</h3>
              <p style={{ color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>Available for buyers</p>
              <div style={{ fontSize: '2rem', fontWeight: '700', color: 'var(--success)' }}>
                {productStats.inStock}
              </div>
            </div>

            <div className="dashboard-card">
              <div style={{ fontSize: '2.2rem', marginBottom: '0.5rem' }}>⚠️</div>
              <h3>Out of Stock</h3>
              <p style={{ color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>Needs restocking</p>
              <div style={{ fontSize: '2rem', fontWeight: '700', color: 'var(--danger)' }}>
                {productStats.outOfStock}
              </div>
            </div>

            <div className="dashboard-card">
              <div style={{ fontSize: '2.2rem', marginBottom: '0.5rem' }}>🔥</div>
              <h3>Units Sold</h3>
              <p style={{ color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>Total product sales</p>
              <div style={{ fontSize: '2rem', fontWeight: '700', color: 'var(--accent)' }}>
                {productStats.totalSold}
              </div>
            </div>
          </div>
        ) : (
          <div className="dashboard-grid" style={{ marginBottom: '2.5rem' }}>
            <Link to="/cart">
              <div className="dashboard-card">
                <div style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>🛒</div>
                <h3>{t('dashboard.shopping_cart')}</h3>
                <p style={{ color: 'var(--text-secondary)' }}>{t('dashboard.shopping_cart_desc')}</p>
                <div style={{ marginTop: '1rem', fontSize: '2rem', fontWeight: '700', color: 'var(--primary)' }}>
                  {cartSummary.itemCount}
                </div>
              </div>
            </Link>

            <Link to="/products">
              <div className="dashboard-card">
                <div style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>📦</div>
                <h3>{t('nav.products')}</h3>
                <p style={{ color: 'var(--text-secondary)' }}>Browse active marketplace items</p>
                <div style={{ marginTop: '1rem', fontSize: '2rem', fontWeight: '700', color: 'var(--primary)' }}>
                  {totalCatalogCount}
                </div>
              </div>
            </Link>

            <Link to="/auctions">
              <div className="dashboard-card">
                <div style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>🔨</div>
                <h3>{t('nav.auctions')}</h3>
                <p style={{ color: 'var(--text-secondary)' }}>Place bids on live auctions</p>
              </div>
            </Link>

            <Link to="/live-shopping">
              <div className="dashboard-card">
                <div style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>📺</div>
                <h3>{t('nav.live_shopping')}</h3>
                <p style={{ color: 'var(--text-secondary)' }}>Join live product showcases</p>
              </div>
            </Link>

            {userRole === 'buyer' && (
              <div className="dashboard-card" style={{ borderLeft: '4px solid var(--primary)' }}>
                <div style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>🏪</div>
                <h3>Sell on BIDORA</h3>
                <p style={{ color: 'var(--text-secondary)', marginBottom: '1rem' }}>
                  Switch to a Seller account to add, edit, and manage products & auctions.
                </p>
                <button onClick={handleBecomeSeller} disabled={upgradingSeller}>
                  {upgradingSeller ? 'Upgrading...' : 'Become a Seller'}
                </button>
              </div>
            )}
          </div>
        )}

        {/* Product Management Table (Seller & Admin) */}
        {canManageProducts && (
          <div className="card">
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '1rem',
              marginBottom: '1.5rem'
            }}>
              <h2 style={{ marginBottom: 0 }}>
                {userRole === 'admin' ? 'All Marketplace Products' : 'My Products'}
              </h2>
              <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
                <input
                  type="search"
                  placeholder="Search products..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  style={{
                    padding: '0.6rem 0.9rem',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--gray-300)',
                    minWidth: '200px'
                  }}
                />
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  style={{
                    padding: '0.6rem 0.9rem',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--gray-300)'
                  }}
                >
                  <option value="">All Categories</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
            </div>

            {filteredProducts.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '3rem 1rem' }}>
                <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>📦</div>
                <h3>No Products Found</h3>
                <p style={{ marginBottom: '1.5rem' }}>
                  {products.length === 0
                    ? 'You have not added any products yet.'
                    : 'No products match your current search or category filter.'}
                </p>
                {products.length === 0 && (
                  <Link to="/add-product">
                    <button>+ Add Your First Product</button>
                  </Link>
                )}
              </div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr style={{ borderBottom: '2px solid var(--gray-200)', textAlign: 'left' }}>
                      <th style={{ padding: '0.75rem' }}>Product</th>
                      <th style={{ padding: '0.75rem' }}>Category</th>
                      <th style={{ padding: '0.75rem' }}>Price</th>
                      <th style={{ padding: '0.75rem' }}>Stock</th>
                      <th style={{ padding: '0.75rem' }}>Sold</th>
                      <th style={{ padding: '0.75rem', textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredProducts.map((product) => {
                      const imgUrl = getProductImageUrl(product.ImageURL)
                      const showImg = Boolean(imgUrl && !failedImages[product.ProductID])
                      const displayName = getLocalizedProductField(product, 'ProductName', language)
                      const catName =
                        (language === 'om' && product.CategoryNameOromoo) ||
                        product.CategoryName ||
                        categoryNameById.get(String(product.CategoryID)) ||
                        'Uncategorized'
                      const stockQty = Number(product.StockQuantity ?? 0)

                      return (
                        <tr key={product.ProductID} style={{ borderBottom: '1px solid var(--gray-100)' }}>
                          <td style={{ padding: '0.85rem 0.75rem' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                              <div style={{
                                width: '52px',
                                height: '52px',
                                borderRadius: 'var(--radius-md)',
                                backgroundColor: 'var(--gray-200)',
                                overflow: 'hidden',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                flexShrink: 0,
                                fontSize: '1.5rem'
                              }}>
                                {showImg ? (
                                  <img
                                    src={imgUrl}
                                    alt={displayName}
                                    onError={() => setFailedImages((prev) => ({ ...prev, [product.ProductID]: true }))}
                                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                  />
                                ) : (
                                  '📦'
                                )}
                              </div>
                              <div>
                                <div style={{ fontWeight: '600', color: 'var(--text-primary)' }}>{displayName}</div>
                                <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                                  {product.Condition || 'New'} • ⭐ {Number(product.Rating || 0).toFixed(1)}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td style={{ padding: '0.85rem 0.75rem' }}>{catName}</td>
                          <td style={{ padding: '0.85rem 0.75rem', fontWeight: '700', color: 'var(--primary)' }}>
                            {product.Price} ETB
                          </td>
                          <td style={{ padding: '0.85rem 0.75rem' }}>
                            <span className={`badge ${stockQty > 0 ? 'success' : 'danger'}`}>
                              {stockQty > 0 ? `${stockQty} in stock` : 'Out of stock'}
                            </span>
                            {stockQty > 0 && stockQty <= Number(product.LowStockThreshold ?? 5) && (
                              <div style={{ color: '#b45309', fontSize: '0.78rem', marginTop: '0.35rem', fontWeight: '700' }}>
                                ⚠ Low stock
                              </div>
                            )}
                          </td>
                          <td style={{ padding: '0.85rem 0.75rem' }}>{product.SoldCount || 0}</td>
                          <td style={{ padding: '0.85rem 0.75rem', textAlign: 'right' }}>
                            <div style={{ display: 'inline-flex', gap: '0.5rem' }}>
                              <Link to={`/products/${product.ProductID}`}>
                                <button className="outline" style={{ padding: '0.4rem 0.75rem', fontSize: '0.875rem' }}>
                                  View
                                </button>
                              </Link>
                              <button
                                className="outline"
                                onClick={() => openEditModal(product)}
                                style={{ padding: '0.4rem 0.75rem', fontSize: '0.875rem' }}
                              >
                                Edit
                              </button>
                              <button
                                className="danger outline"
                                disabled={deletingId === product.ProductID}
                                onClick={() => handleDeleteProduct(product)}
                                style={{ padding: '0.4rem 0.75rem', fontSize: '0.875rem' }}
                              >
                                {deletingId === product.ProductID ? '...' : 'Delete'}
                              </button>
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Edit Product Modal */}
        {editingProduct && (
          <div style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0,0,0,0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '1rem'
          }}>
            <div className="card" style={{ width: '100%', maxWidth: '640px', maxHeight: '90vh', overflowY: 'auto' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
                <h2 style={{ marginBottom: 0 }}>Edit Product</h2>
                <button className="outline" onClick={closeEditModal} style={{ padding: '0.35rem 0.75rem' }}>
                  ✕
                </button>
              </div>

              <form onSubmit={handleEditSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div className="form-group">
                  <label>Product Name (English) *</label>
                  <input
                    type="text"
                    value={editForm.ProductName}
                    onChange={(e) => setEditForm({ ...editForm, ProductName: e.target.value })}
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Product Name (Afaan Oromoo)</label>
                  <input
                    type="text"
                    value={editForm.ProductNameOromoo}
                    onChange={(e) => setEditForm({ ...editForm, ProductNameOromoo: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label>Description (English)</label>
                  <textarea
                    rows="3"
                    value={editForm.Description}
                    onChange={(e) => setEditForm({ ...editForm, Description: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label>Description (Afaan Oromoo)</label>
                  <textarea
                    rows="2"
                    value={editForm.DescriptionOromoo}
                    onChange={(e) => setEditForm({ ...editForm, DescriptionOromoo: e.target.value })}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label>Price (ETB) *</label>
                    <input
                      type="number"
                      min="0.01"
                      step="0.01"
                      value={editForm.Price}
                      onChange={(e) => setEditForm({ ...editForm, Price: e.target.value })}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label>Stock Quantity *</label>
                    <input
                      type="number"
                      min="0"
                      value={editForm.StockQuantity}
                      onChange={(e) => setEditForm({ ...editForm, StockQuantity: e.target.value })}
                      required
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label>Category</label>
                    <select
                      value={editForm.CategoryID}
                      onChange={(e) => setEditForm({ ...editForm, CategoryID: e.target.value })}
                    >
                      <option value="">Select a category</option>
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label>Condition</label>
                    <select
                      value={editForm.Condition}
                      onChange={(e) => setEditForm({ ...editForm, Condition: e.target.value })}
                    >
                      {CONDITION_OPTIONS.map((cond) => (
                        <option key={cond} value={cond}>{cond}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="form-group">
                  <label>Replace Image (optional)</label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => setEditForm({ ...editForm, ImageFile: e.target.files[0] || null })}
                  />
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem' }}>
                  <button type="button" className="outline" onClick={closeEditModal} disabled={savingEdit}>
                    Cancel
                  </button>
                  <button type="submit" disabled={savingEdit}>
                    {savingEdit ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default Dashboard
