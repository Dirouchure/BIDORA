import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import authService from '../services/authService'
import notificationService from '../services/notificationService'
import Loader from '../components/Loader'

function Notifications() {
  const isAuthenticated = authService.isAuthenticated()
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!isAuthenticated) {
      setLoading(false)
      return
    }
    loadNotifications()
  }, [isAuthenticated])

  const loadNotifications = async () => {
    try {
      setLoading(true)
      const res = await notificationService.getNotifications()
      setNotifications(res.notifications || [])
      setError('')
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load notifications.')
    } finally {
      setLoading(false)
    }
  }

  const handleMarkRead = async (id) => {
    try {
      await notificationService.markRead(id)
      setNotifications((prev) =>
        prev.map((n) => (n.NotificationID === id ? { ...n, IsRead: true } : n))
      )
    } catch {
      /* ignore */
    }
  }

  const handleMarkAllRead = async () => {
    try {
      await notificationService.markAllRead()
      setNotifications((prev) => prev.map((n) => ({ ...n, IsRead: true })))
    } catch {
      /* ignore */
    }
  }

  if (!isAuthenticated) {
    return (
      <div className="container" style={{ padding: '4rem 0', textAlign: 'center' }}>
        <div className="card" style={{ maxWidth: '500px', margin: '0 auto', padding: '3rem' }}>
          <h2>Sign In to View Notifications</h2>
          <Link to="/login"><button style={{ marginTop: '1rem' }}>Sign In</button></Link>
        </div>
      </div>
    )
  }

  if (loading) return <Loader />

  return (
    <div className="container" style={{ padding: '2rem 0', minHeight: '75vh' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <h1 style={{ marginBottom: 0 }}>🔔 Notifications</h1>
        {notifications.some((n) => !n.IsRead) && (
          <button className="outline" onClick={handleMarkAllRead}>Mark All Read</button>
        )}
      </div>

      {error && <div className="alert error" style={{ marginBottom: '1rem' }}>{error}</div>}

      {notifications.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
          <div style={{ fontSize: '3.5rem', marginBottom: '0.75rem' }}>🔕</div>
          <h3>No notifications yet</h3>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {notifications.map((n) => (
            <div
              key={n.NotificationID}
              className="card"
              style={{
                borderLeft: n.IsRead ? '4px solid var(--gray-200)' : '4px solid var(--primary)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '1rem'
              }}
            >
              <div>
                <div style={{ fontWeight: '700', marginBottom: '0.25rem' }}>
                  {n.Title} {!n.IsRead && <span className="badge primary">New</span>}
                </div>
                <p style={{ marginBottom: '0.25rem' }}>{n.Message}</p>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  {n.NotificationType} • {new Date(n.CreatedAt).toLocaleString()}
                </div>
              </div>
              {!n.IsRead && (
                <button className="outline" onClick={() => handleMarkRead(n.NotificationID)}>
                  Mark Read
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default Notifications
