import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import authService from '../services/authService'
import orderService from '../services/orderService'
import paymentService from '../services/paymentService'
import deliveryService from '../services/deliveryService'
import Loader from '../components/Loader'

function Orders() {
  const isAuthenticated = authService.isAuthenticated()
  const user = authService.getUser()
  const role = (user?.role || 'buyer').toLowerCase()
  const isSellerOrAdmin = role === 'seller' || role === 'admin'

  const [tab, setTab] = useState(role === 'seller' ? 'seller' : 'buyer')
  const [orders, setOrders] = useState([])
  const [providers, setProviders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const [trackingOrder, setTrackingOrder] = useState(null)
  const [trackingData, setTrackingData] = useState({ delivery: null, events: [] })
  const [assignModalOrder, setAssignModalOrder] = useState(null)
  const [assignForm, setAssignForm] = useState({ method: 'seller', providerId: '' })

  useEffect(() => {
    if (!isAuthenticated) {
      setLoading(false)
      return
    }
    loadOrders()
  }, [tab, isAuthenticated])

  const loadOrders = async () => {
    try {
      setLoading(true)
      setError('')
      if (tab === 'seller' && isSellerOrAdmin) {
        const [ordRes, provRes] = await Promise.all([
          orderService.getSellerOrders(),
          deliveryService.getProviders().catch(() => ({ providers: [] }))
        ])
        setOrders(ordRes.orders || [])
        setProviders(provRes.providers || [])
      } else {
        const ordRes = await orderService.getUserOrders()
        setOrders(ordRes.orders || [])
      }
    } catch (err) {
      console.error('Error loading orders:', err)
      setError(err.response?.data?.error || 'Failed to load orders.')
    } finally {
      setLoading(false)
    }
  }

  const handlePayNow = async (order) => {
    try {
      setError('')
      const provider = order.PaymentMethod && order.PaymentMethod !== 'cash' ? order.PaymentMethod : 'telebirr'
      const init = await paymentService.initiatePayment(order.OrderID, provider)
      if (init.reference) {
        await paymentService.simulatePayment(init.reference, 'success')
      }
      setNotice(`✅ Payment completed for order ${order.OrderNumber}`)
      await loadOrders()
    } catch (err) {
      setError(err.response?.data?.error || 'Payment failed.')
    }
  }

  const handleCancelOrder = async (order) => {
    if (!window.confirm(`Cancel order ${order.OrderNumber}?`)) return
    try {
      setError('')
      await orderService.cancelOrder(order.OrderID)
      setNotice(`Order ${order.OrderNumber} cancelled and stock restored.`)
      await loadOrders()
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to cancel order.')
    }
  }

  const handleSellerStatus = async (orderId, nextStatus) => {
    try {
      setError('')
      await orderService.updateOrderStatus(orderId, nextStatus)
      setNotice(`✅ Order status updated to ${nextStatus}`)
      await loadOrders()
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to update order status.')
    }
  }

  const handleOpenTracking = async (order) => {
    try {
      setError('')
      const res = await deliveryService.trackOrder(order.OrderID)
      setTrackingOrder(order)
      setTrackingData({ delivery: res.delivery, events: res.events || [] })
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load tracking details.')
    }
  }

  const handleConfirmReceipt = async (deliveryId) => {
    try {
      await deliveryService.confirmReceipt(deliveryId)
      setNotice('✅ Delivery receipt confirmed!')
      setTrackingOrder(null)
      await loadOrders()
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to confirm receipt.')
    }
  }

  const handleAssignDelivery = async (e) => {
    e.preventDefault()
    if (!assignModalOrder) return
    try {
      setError('')
      await deliveryService.assignDelivery({
        orderId: assignModalOrder.OrderID,
        method: assignForm.method,
        providerId: assignForm.method === 'provider' ? assignForm.providerId : undefined
      })
      setNotice(`✅ Delivery assigned for ${assignModalOrder.OrderNumber}`)
      setAssignModalOrder(null)
      await loadOrders()
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to assign delivery.')
    }
  }

  if (!isAuthenticated) {
    return (
      <div className="container" style={{ padding: '4rem 0', textAlign: 'center' }}>
        <div className="card" style={{ maxWidth: '500px', margin: '0 auto', padding: '3rem' }}>
          <h2>Sign In to View Orders</h2>
          <Link to="/login"><button style={{ marginTop: '1rem' }}>Sign In</button></Link>
        </div>
      </div>
    )
  }

  if (loading) return <Loader />

  return (
    <div className="container" style={{ padding: '2rem 0', minHeight: '75vh' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '2rem' }}>
        <h1 style={{ marginBottom: 0 }}>📦 Orders & Delivery Tracking</h1>
        {isSellerOrAdmin && (
          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <button className={tab === 'buyer' ? '' : 'outline'} onClick={() => setTab('buyer')}>
              My Purchases
            </button>
            <button className={tab === 'seller' ? '' : 'outline'} onClick={() => setTab('seller')}>
              Customer Orders (Seller)
            </button>
          </div>
        )}
      </div>

      {notice && <div className="alert success" style={{ marginBottom: '1.5rem' }}>{notice}</div>}
      {error && <div className="alert error" style={{ marginBottom: '1.5rem' }}>{error}</div>}

      {orders.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '4rem 2rem' }}>
          <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>📭</div>
          <h3>No Orders Yet</h3>
          <p>{tab === 'seller' ? 'No customer orders have arrived yet.' : 'Start shopping to place your first order!'}</p>
          <Link to="/products"><button style={{ marginTop: '1rem' }}>Browse Products</button></Link>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {orders.map((order) => (
            <div key={order.OrderID} className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem', marginBottom: '1rem', paddingBottom: '1rem', borderBottom: '1px solid var(--gray-200)' }}>
                <div>
                  <div style={{ fontWeight: '700', fontSize: '1.1rem' }}>Order #{order.OrderNumber}</div>
                  <div style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                    {new Date(order.CreatedAt).toLocaleString()} • {tab === 'seller' ? `Buyer: ${order.BuyerName}` : `Seller: ${order.SellerName || 'BIDORA Seller'}`}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                  <span className={`badge ${order.OrderStatus === 'Delivered' ? 'success' : order.OrderStatus === 'Cancelled' ? 'danger' : 'primary'}`}>
                    {order.OrderStatus}
                  </span>
                  <span className={`badge ${order.PaymentStatus === 'Paid' ? 'success' : 'warning'}`}>
                    Payment: {order.PaymentStatus}
                  </span>
                </div>
              </div>

              {(order.items || []).length > 0 && (
                <div style={{ marginBottom: '1rem' }}>
                  {order.items.map((it) => (
                    <div key={it.OrderItemID} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.35rem 0', fontSize: '0.95rem' }}>
                      <span>{it.ProductName} × {it.Quantity}</span>
                      <span style={{ fontWeight: '600' }}>{it.TotalPrice} ETB</span>
                    </div>
                  ))}
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', paddingTop: '0.75rem', borderTop: '1px solid var(--gray-100)' }}>
                <div>
                  <strong>Total: {order.TotalAmount} ETB</strong>
                  {order.ShippingCity && (
                    <span style={{ marginLeft: '1rem', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                      📍 {order.ShippingCity}, {order.ShippingAddress}
                    </span>
                  )}
                </div>

                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <button className="outline" onClick={() => handleOpenTracking(order)}>
                    🚚 Track Delivery
                  </button>

                  {tab === 'buyer' && order.PaymentStatus !== 'Paid' && order.OrderStatus !== 'Cancelled' && (
                    <button onClick={() => handlePayNow(order)}>💳 Pay Now</button>
                  )}

                  {tab === 'buyer' && order.OrderStatus === 'Pending' && (
                    <button className="danger outline" onClick={() => handleCancelOrder(order)}>Cancel</button>
                  )}

                  {tab === 'seller' && order.OrderStatus === 'Pending' && (
                    <button onClick={() => handleSellerStatus(order.OrderID, 'Preparing')}>Mark Preparing</button>
                  )}

                  {tab === 'seller' && order.OrderStatus === 'Preparing' && (
                    <button onClick={() => handleSellerStatus(order.OrderID, 'Shipped')}>Mark Shipped</button>
                  )}

                  {tab === 'seller' && !order.DeliveryID && order.OrderStatus !== 'Cancelled' && (
                    <button className="outline" onClick={() => { setAssignModalOrder(order); setAssignForm({ method: 'seller', providerId: providers[0]?.ProviderID || '' }) }}>
                      Assign Delivery
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Tracking Modal */}
      {trackingOrder && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '1rem' }}>
          <div className="card" style={{ width: '100%', maxWidth: '520px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ marginBottom: 0 }}>Delivery Tracking — {trackingOrder.OrderNumber}</h3>
              <button className="outline" onClick={() => setTrackingOrder(null)}>✕</button>
            </div>
            {!trackingData.delivery ? (
              <p>Delivery has not been assigned by the seller yet. Current order status: <strong>{trackingOrder.OrderStatus}</strong>.</p>
            ) : (
              <div>
                <p><strong>Tracking #:</strong> {trackingData.delivery.TrackingNumber}</p>
                <p><strong>Status:</strong> {trackingData.delivery.DeliveryStatus}</p>
                <p><strong>Method:</strong> {trackingData.delivery.ProviderName || 'Seller Delivery'}</p>
                <div style={{ marginTop: '1rem', borderTop: '1px solid var(--gray-200)', paddingTop: '1rem' }}>
                  <strong>Timeline</strong>
                  {trackingData.events.map((ev) => (
                    <div key={ev.EventID} style={{ padding: '0.5rem 0', borderBottom: '1px solid var(--gray-100)', fontSize: '0.9rem' }}>
                      <strong>{ev.Status}</strong> — {ev.Note} ({new Date(ev.CreatedAt).toLocaleString()})
                    </div>
                  ))}
                </div>
                {tab === 'buyer' && trackingData.delivery.DeliveryStatus !== 'Delivered' && (
                  <button style={{ marginTop: '1.25rem', width: '100%' }} onClick={() => handleConfirmReceipt(trackingData.delivery.DeliveryID)}>
                    ✅ Confirm Receipt
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Assign Delivery Modal */}
      {assignModalOrder && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '1rem' }}>
          <div className="card" style={{ width: '100%', maxWidth: '460px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ marginBottom: 0 }}>Assign Delivery — {assignModalOrder.OrderNumber}</h3>
              <button className="outline" onClick={() => setAssignModalOrder(null)}>✕</button>
            </div>
            <form onSubmit={handleAssignDelivery} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div className="form-group">
                <label>Delivery Method</label>
                <select value={assignForm.method} onChange={(e) => setAssignForm({ ...assignForm, method: e.target.value })}>
                  <option value="seller">Seller-Managed Delivery</option>
                  <option value="provider">Third-Party Delivery Provider</option>
                </select>
              </div>
              {assignForm.method === 'provider' && (
                <div className="form-group">
                  <label>Select Provider</label>
                  <select value={assignForm.providerId} onChange={(e) => setAssignForm({ ...assignForm, providerId: e.target.value })} required>
                    <option value="">Choose provider</option>
                    {providers.map((p) => (
                      <option key={p.ProviderID} value={p.ProviderID}>{p.CompanyName} ({p.Phone})</option>
                    ))}
                  </select>
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
                <button type="button" className="outline" onClick={() => setAssignModalOrder(null)}>Cancel</button>
                <button type="submit">Assign Delivery</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default Orders
