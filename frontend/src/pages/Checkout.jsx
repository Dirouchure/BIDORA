import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLanguage } from '../contexts/LanguageContext'
import cartService from '../services/cartService'
import orderService from '../services/orderService'
import paymentService from '../services/paymentService'
import authService from '../services/authService'
import { getProductImageUrl } from '../services/productService'
import Loader from '../components/Loader'

function Checkout() {
  const navigate = useNavigate()
  const { t } = useLanguage()
  const [cart, setCart] = useState({ items: [], total: 0 })
  const [loading, setLoading] = useState(true)
  const [processing, setProcessing] = useState(false)
  const [error, setError] = useState('')

  const [formData, setFormData] = useState(() => {
    const user = authService.getUser() || {}
    return {
      fullName: user.fullName || '',
      phone: user.phoneNumber || '',
      email: user.email || '',
      address: '',
      city: '',
      region: 'Addis Ababa',
      paymentMethod: 'telebirr',
      deliveryMethod: 'standard'
    }
  })

  useEffect(() => {
    fetchCart()
  }, [])

  const fetchCart = async () => {
    try {
      setLoading(true)
      const response = await cartService.getCart()
      
      if (!response.cart || response.cart.items.length === 0) {
        navigate('/cart')
        return
      }
      
      setCart(response.cart)
      setError('')
    } catch (err) {
      console.error('Error fetching cart:', err)
      setError('Failed to load cart. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleInputChange = (e) => {
    const { name, value } = e.target
    setFormData({ ...formData, [name]: value })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!formData.fullName || !formData.phone || !formData.address || !formData.city) {
      setError('Please fill in all required fields')
      return
    }

    try {
      setProcessing(true)
      setError('')

      const orderRes = await orderService.createOrder({
        shippingName: formData.fullName,
        shippingPhone: formData.phone,
        shippingCity: formData.city,
        shippingRegion: formData.region,
        shippingAddress: formData.address,
        paymentMethod: formData.paymentMethod,
        deliveryMethod: formData.deliveryMethod
      })

      const createdOrders = orderRes.orders || []
      if (formData.paymentMethod !== 'cash' && createdOrders.length > 0) {
        const providerName = formData.paymentMethod === 'mpesa' ? 'mock' : formData.paymentMethod
        for (const ord of createdOrders) {
          try {
            const payRes = await paymentService.initiatePayment(ord.OrderID, providerName)
            if (payRes.reference) {
              await paymentService.simulatePayment(payRes.reference, 'success')
            }
          } catch (payErr) {
            console.warn('Payment step note:', payErr.response?.data?.error || payErr.message)
          }
        }
      }

      navigate('/orders')
    } catch (err) {
      console.error('Checkout error:', err)
      setError(err.response?.data?.error || err.response?.data?.message || 'Failed to place order. Please try again.')
      setProcessing(false)
    }
  }

  if (loading) {
    return <Loader />
  }

  const deliveryFee = formData.deliveryMethod === 'express' ? 150 : 50
  const finalTotal = cart.total + deliveryFee

  return (
    <div className="container" style={{ padding: '2rem 0', maxWidth: '1200px' }}>
      <h1 style={{ marginBottom: '2rem' }}>🛒 {t('common.checkout') || 'Checkout'}</h1>

      {error && (
        <div className="alert error" style={{ marginBottom: '2rem' }}>
          {error}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 400px', gap: '2rem', alignItems: 'start' }}>
        {/* Checkout Form */}
        <div className="card">
          <h2 style={{ marginBottom: '2rem' }}>📝 {t('common.delivery_info') || 'Delivery Information'}</h2>
          
          <form onSubmit={handleSubmit}>
            {/* Contact Information */}
            <div style={{ marginBottom: '2rem' }}>
              <h3 style={{ fontSize: '1.1rem', marginBottom: '1rem', color: 'var(--primary)' }}>
                📞 Contact Details
              </h3>
              
              <div className="form-group">
                <label>Full Name *</label>
                <input
                  type="text"
                  name="fullName"
                  value={formData.fullName}
                  onChange={handleInputChange}
                  required
                  placeholder="Enter your full name"
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label>Phone Number *</label>
                  <input
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleInputChange}
                    required
                    placeholder="0912345678"
                  />
                </div>

                <div className="form-group">
                  <label>Email</label>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    placeholder="your.email@example.com"
                  />
                </div>
              </div>
            </div>

            {/* Delivery Address */}
            <div style={{ marginBottom: '2rem' }}>
              <h3 style={{ fontSize: '1.1rem', marginBottom: '1rem', color: 'var(--primary)' }}>
                🏠 Delivery Address
              </h3>

              <div className="form-group">
                <label>Street Address *</label>
                <textarea
                  name="address"
                  value={formData.address}
                  onChange={handleInputChange}
                  required
                  rows="3"
                  placeholder="Enter your complete address"
                  style={{ resize: 'vertical' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label>City *</label>
                  <input
                    type="text"
                    name="city"
                    value={formData.city}
                    onChange={handleInputChange}
                    required
                    placeholder="e.g., Addis Ababa"
                  />
                </div>

                <div className="form-group">
                  <label>Region</label>
                  <select
                    name="region"
                    value={formData.region}
                    onChange={handleInputChange}
                  >
                    <option value="">Select Region</option>
                    <option value="Addis Ababa">Addis Ababa</option>
                    <option value="Oromia">Oromia</option>
                    <option value="Amhara">Amhara</option>
                    <option value="Tigray">Tigray</option>
                    <option value="SNNPR">SNNPR</option>
                    <option value="Somali">Somali</option>
                    <option value="Afar">Afar</option>
                    <option value="Benishangul-Gumuz">Benishangul-Gumuz</option>
                    <option value="Gambela">Gambela</option>
                    <option value="Harari">Harari</option>
                    <option value="Dire Dawa">Dire Dawa</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Delivery Method */}
            <div style={{ marginBottom: '2rem' }}>
              <h3 style={{ fontSize: '1.1rem', marginBottom: '1rem', color: 'var(--primary)' }}>
                🚚 Delivery Method
              </h3>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <label style={{
                  display: 'flex',
                  alignItems: 'center',
                  padding: '1rem',
                  border: '2px solid',
                  borderColor: formData.deliveryMethod === 'standard' ? 'var(--primary)' : 'var(--gray-300)',
                  borderRadius: 'var(--radius-md)',
                  cursor: 'pointer',
                  backgroundColor: formData.deliveryMethod === 'standard' ? 'var(--primary-light)' : 'transparent'
                }}>
                  <input
                    type="radio"
                    name="deliveryMethod"
                    value="standard"
                    checked={formData.deliveryMethod === 'standard'}
                    onChange={handleInputChange}
                    style={{ marginRight: '1rem' }}
                  />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: '600' }}>📦 Standard Delivery</div>
                    <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>3-5 business days - 50 ETB</div>
                  </div>
                </label>

                <label style={{
                  display: 'flex',
                  alignItems: 'center',
                  padding: '1rem',
                  border: '2px solid',
                  borderColor: formData.deliveryMethod === 'express' ? 'var(--primary)' : 'var(--gray-300)',
                  borderRadius: 'var(--radius-md)',
                  cursor: 'pointer',
                  backgroundColor: formData.deliveryMethod === 'express' ? 'var(--primary-light)' : 'transparent'
                }}>
                  <input
                    type="radio"
                    name="deliveryMethod"
                    value="express"
                    checked={formData.deliveryMethod === 'express'}
                    onChange={handleInputChange}
                    style={{ marginRight: '1rem' }}
                  />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: '600' }}>⚡ Express Delivery</div>
                    <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>1-2 business days - 150 ETB</div>
                  </div>
                </label>
              </div>
            </div>

            {/* Payment Method */}
            <div style={{ marginBottom: '2rem' }}>
              <h3 style={{ fontSize: '1.1rem', marginBottom: '1rem', color: 'var(--primary)' }}>
                💳 Payment Method
              </h3>

              <div className="form-group">
                <select
                  name="paymentMethod"
                  value={formData.paymentMethod}
                  onChange={handleInputChange}
                  style={{ fontSize: '1rem' }}
                >
                  <option value="telebirr">📱 Telebirr</option>
                  <option value="cbebirr">🏦 CBE Birr</option>
                  <option value="awashbirr">🏛️ Awash Birr</option>
                  <option value="ebirr">💵 E-Birr</option>
                  <option value="amole">💳 Amole</option>
                  <option value="cash">💵 Cash on Delivery</option>
                </select>
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={processing}
              style={{
                width: '100%',
                padding: '1.25rem',
                fontSize: '1.25rem',
                fontWeight: '700',
                backgroundColor: processing ? 'var(--gray-400)' : 'var(--primary)',
                cursor: processing ? 'not-allowed' : 'pointer'
              }}
            >
              {processing ? '⏳ Processing...' : '🎉 Place Order'}
            </button>
          </form>
        </div>

        {/* Order Summary */}
        <div>
          <div className="card" style={{ position: 'sticky', top: '100px' }}>
            <h2 style={{ marginBottom: '1.5rem' }}>📋 Order Summary</h2>

            {/* Cart Items */}
            <div style={{ marginBottom: '1.5rem', maxHeight: '300px', overflowY: 'auto' }}>
              {cart.items.map(item => (
                <div key={item.CartItemID} style={{
                  display: 'flex',
                  gap: '1rem',
                  marginBottom: '1rem',
                  paddingBottom: '1rem',
                  borderBottom: '1px solid var(--gray-200)'
                }}>
                  {getProductImageUrl(item.ImageURL) ? (
                    <img
                      src={getProductImageUrl(item.ImageURL)}
                      alt={item.ProductName}
                      style={{
                        width: '60px',
                        height: '60px',
                        objectFit: 'cover',
                        borderRadius: 'var(--radius-md)'
                      }}
                    />
                  ) : (
                    <div style={{
                      width: '60px',
                      height: '60px',
                      backgroundColor: 'var(--gray-200)',
                      borderRadius: 'var(--radius-md)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '1.5rem'
                    }}>
                      📦
                    </div>
                  )}
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: '600', fontSize: '0.95rem' }}>{item.ProductName}</div>
                    <div style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                      Qty: {item.Quantity} × {item.Price} ETB
                    </div>
                  </div>
                  <div style={{ fontWeight: '700', color: 'var(--primary)' }}>
                    {item.Subtotal} ETB
                  </div>
                </div>
              ))}
            </div>

            {/* Price Breakdown */}
            <div style={{ marginBottom: '1.5rem', paddingTop: '1rem', borderTop: '2px solid var(--gray-200)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                <span>Subtotal:</span>
                <span style={{ fontWeight: '600' }}>{cart.total.toFixed(2)} ETB</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                <span>Delivery Fee:</span>
                <span style={{ fontWeight: '600' }}>{deliveryFee} ETB</span>
              </div>
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: '1.25rem',
                fontWeight: '700',
                color: 'var(--primary)',
                paddingTop: '1rem',
                borderTop: '2px solid var(--gray-300)'
              }}>
                <span>Total:</span>
                <span>{finalTotal.toFixed(2)} ETB</span>
              </div>
            </div>

            {/* Security Badge */}
            <div style={{
              padding: '1rem',
              backgroundColor: 'var(--success-light)',
              borderRadius: 'var(--radius-md)',
              textAlign: 'center',
              fontSize: '0.9rem',
              color: 'var(--success-dark)'
            }}>
              🔒 Secure Checkout - Your information is protected
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Checkout
