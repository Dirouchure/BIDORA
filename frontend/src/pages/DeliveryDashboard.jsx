import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import authService from '../services/authService'
import deliveryService from '../services/deliveryService'
import Loader from '../components/Loader'

const NEXT_STATUS = {
  Assigned: 'PickedUp',
  PickedUp: 'InTransit',
  InTransit: 'Delivered'
}

function DeliveryDashboard() {
  const isAuthenticated = authService.isAuthenticated()
  const [deliveries, setDeliveries] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    if (!isAuthenticated) {
      setLoading(false)
      return
    }
    loadDeliveries()
  }, [isAuthenticated])

  const loadDeliveries = async () => {
    try {
      setLoading(true)
      const res = await deliveryService.getAssignedDeliveries()
      setDeliveries(res.deliveries || [])
      setError('')
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load assigned deliveries.')
    } finally {
      setLoading(false)
    }
  }

  const handleAdvance = async (deliveryId, status) => {
    try {
      setError('')
      await deliveryService.updateStatus(deliveryId, status)
      setNotice(`✅ Delivery updated to ${status}`)
      await loadDeliveries()
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to update delivery status.')
    }
  }

  if (!isAuthenticated) {
    return (
      <div className="container" style={{ padding: '4rem 0', textAlign: 'center' }}>
        <div className="card" style={{ maxWidth: '500px', margin: '0 auto', padding: '3rem' }}>
          <h2>Sign In as Delivery Provider</h2>
          <Link to="/login"><button style={{ marginTop: '1rem' }}>Sign In</button></Link>
        </div>
      </div>
    )
  }

  if (loading) return <Loader />

  return (
    <div className="container" style={{ padding: '2rem 0', minHeight: '75vh' }}>
      <h1 style={{ marginBottom: '1.5rem' }}>🚚 Assigned Deliveries</h1>
      {notice && <div className="alert success" style={{ marginBottom: '1rem' }}>{notice}</div>}
      {error && <div className="alert error" style={{ marginBottom: '1rem' }}>{error}</div>}

      {deliveries.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
          <h3>No assigned deliveries yet</h3>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {deliveries.map((d) => {
            const next = NEXT_STATUS[d.DeliveryStatus]
            return (
              <div key={d.DeliveryID} className="card" style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem', alignItems: 'center' }}>
                <div>
                  <div style={{ fontWeight: '700', fontSize: '1.1rem' }}>
                    {d.OrderNumber} • {d.TrackingNumber}
                  </div>
                  <div style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>
                    Recipient: {d.ShippingName} ({d.ShippingPhone}) • {d.ShippingCity}, {d.ShippingAddress}
                  </div>
                  <div style={{ marginTop: '0.4rem' }}>
                    <span className={`badge ${d.DeliveryStatus === 'Delivered' ? 'success' : d.DeliveryStatus === 'Failed' ? 'danger' : 'primary'}`}>
                      {d.DeliveryStatus}
                    </span>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  {next && (
                    <button onClick={() => handleAdvance(d.DeliveryID, next)}>
                      Mark {next}
                    </button>
                  )}
                  {['Assigned', 'PickedUp', 'InTransit'].includes(d.DeliveryStatus) && (
                    <button className="danger outline" onClick={() => handleAdvance(d.DeliveryID, 'Failed')}>
                      Mark Failed
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default DeliveryDashboard
