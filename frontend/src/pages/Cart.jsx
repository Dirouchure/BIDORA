import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useLanguage } from '../contexts/LanguageContext'
import cartService from '../services/cartService'
import { getProductImageUrl } from '../services/productService'
import Loader from '../components/Loader'

function Cart() {
  const navigate = useNavigate()
  const { t } = useLanguage()
  const [cart, setCart] = useState({ items: [], total: 0 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [updating, setUpdating] = useState(false)
  const [failedImages, setFailedImages] = useState({})

  useEffect(() => {
    fetchCart()
  }, [])

  const fetchCart = async () => {
    try {
      setLoading(true)
      const response = await cartService.getCart()
      setCart(response.cart || { items: [], total: 0 })
      setError('')
    } catch (err) {
      console.error('Error fetching cart:', err)
      setError('Failed to load cart. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const updateQuantity = async (itemId, quantity) => {
    if (quantity < 1) {
      removeItem(itemId)
      return
    }

    try {
      setUpdating(true)
      await cartService.updateCartItem(itemId, { quantity })
      await fetchCart()
    } catch (err) {
      console.error('Error updating cart:', err)
      setError('Failed to update item quantity.')
    } finally {
      setUpdating(false)
    }
  }

  const removeItem = async (itemId) => {
    if (!confirm('Remove this item from cart?')) return

    try {
      setUpdating(true)
      await cartService.removeFromCart(itemId)
      await fetchCart()
    } catch (err) {
      console.error('Error removing item:', err)
      setError('Failed to remove item.')
    } finally {
      setUpdating(false)
    }
  }

  const handleCheckout = () => {
    if (cart.items.length === 0) return
    navigate('/checkout')
  }

  if (loading) {
    return <Loader />
  }

  return (
    <div className="container" style={{ padding: '2rem 0' }}>
      <h1>{t('cart.title')} 🛒</h1>

      {error && (
        <div className="alert error">{error}</div>
      )}

      {cart.items.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '3rem', marginTop: '2rem' }}>
          <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>🛒</div>
          <h3>Your cart is empty</h3>
          <p>Add some products to get started!</p>
          <Link to="/products">
            <button style={{ marginTop: '1rem' }}>Browse Products</button>
          </Link>
        </div>
      ) : (
        <div className="grid" style={{ gridTemplateColumns: '2fr 1fr', gap: '2rem', marginTop: '2rem' }}>
          <div>
            {cart.items.map((item) => (
              <div key={item.CartItemID} className="card" style={{ marginBottom: '1rem', padding: '1.5rem' }}>
                <div style={{ display: 'flex', gap: '1.5rem' }}>
                  <div style={{
                    width: '120px',
                    height: '120px',
                    backgroundColor: 'var(--gray-200)',
                    borderRadius: 'var(--radius-md)',
                    flexShrink: 0,
                    overflow: 'hidden',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '3rem'
                  }}>
                    {getProductImageUrl(item.ImageURL) && !failedImages[item.CartItemID] ? (
                      <img
                        src={getProductImageUrl(item.ImageURL)}
                        alt={item.ProductName}
                        onError={() => setFailedImages((prev) => ({ ...prev, [item.CartItemID]: true }))}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    ) : (
                      '📦'
                    )}
                  </div>
                  <div style={{ flex: 1 }}>
                    <h3 style={{ marginBottom: '0.5rem' }}>{item.ProductName}</h3>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '1rem' }}>
                      {item.Description?.substring(0, 100)}...
                    </p>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <button
                          className="outline"
                          onClick={() => updateQuantity(item.CartItemID, item.Quantity - 1)}
                          disabled={updating}
                          style={{ padding: '0.25rem 0.75rem', fontSize: '1.2rem' }}
                        >
                          −
                        </button>
                        <span style={{ minWidth: '40px', textAlign: 'center', fontWeight: '600' }}>
                          {item.Quantity}
                        </span>
                        <button
                          className="outline"
                          onClick={() => updateQuantity(item.CartItemID, item.Quantity + 1)}
                          disabled={updating}
                          style={{ padding: '0.25rem 0.75rem', fontSize: '1.2rem' }}
                        >
                          +
                        </button>
                      </div>
                      <div style={{ fontSize: '1.25rem', fontWeight: '700', color: 'var(--primary)' }}>
                        {item.Price * item.Quantity} ETB
                      </div>
                      <button
                        className="danger outline"
                        onClick={() => removeItem(item.CartItemID)}
                        disabled={updating}
                        style={{ marginLeft: 'auto' }}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div>
            <div className="card" style={{ position: 'sticky', top: '90px' }}>
              <h3>Order Summary</h3>
              <div style={{ margin: '1.5rem 0', borderTop: '1px solid var(--gray-200)', paddingTop: '1.5rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                  <span>Subtotal ({cart.items.length} items):</span>
                  <span style={{ fontWeight: '600' }}>{cart.total} ETB</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                  <span>Shipping:</span>
                  <span style={{ fontWeight: '600' }}>Free</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                  <span>Tax:</span>
                  <span style={{ fontWeight: '600' }}>Calculated at checkout</span>
                </div>
              </div>
              <div style={{
                borderTop: '2px solid var(--gray-300)',
                paddingTop: '1rem',
                marginBottom: '1.5rem'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.25rem' }}>
                  <span style={{ fontWeight: '700' }}>Total:</span>
                  <span style={{ fontWeight: '700', color: 'var(--primary)' }}>{cart.total} ETB</span>
                </div>
              </div>
              <button
                onClick={handleCheckout}
                disabled={updating}
                style={{ width: '100%', padding: '1rem', fontSize: '1.1rem' }}
              >
                Proceed to Checkout
              </button>
              <Link to="/products">
                <button className="outline" style={{ width: '100%', marginTop: '0.75rem' }}>
                  Continue Shopping
                </button>
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default Cart
