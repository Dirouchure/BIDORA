import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import authService from '../services/authService'
import adminService from '../services/adminService'
import categoryService from '../services/categoryService'
import Loader from '../components/Loader'

function AdminDashboard() {
  const user = authService.getUser()
  const isAdmin = user?.role === 'admin'

  const [tab, setTab] = useState('overview')
  const [stats, setStats] = useState(null)
  const [users, setUsers] = useState([])
  const [sellers, setSellers] = useState([])
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [orders, setOrders] = useState([])
  const [reports, setReports] = useState([])
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const [newCat, setNewCat] = useState({ CategoryName: '', CategoryNameOromoo: '', CategoryNameAmharic: '' })

  useEffect(() => {
    if (!isAdmin) {
      setLoading(false)
      return
    }
    loadAll()
  }, [isAdmin])

  const loadAll = async () => {
    try {
      setLoading(true)
      const [s, u, sl, p, c, o, r, l] = await Promise.all([
        adminService.getStats(),
        adminService.getUsers(),
        adminService.getSellers(),
        adminService.getProducts(),
        categoryService.getAllCategories(),
        adminService.getOrders(),
        adminService.getReports(),
        adminService.getLogs()
      ])
      setStats(s.stats)
      setUsers(u.users || [])
      setSellers(sl.sellers || [])
      setProducts(p.products || [])
      setCategories(c.categories || [])
      setOrders(o.orders || [])
      setReports(r.reports || [])
      setLogs(l.logs || [])
      setError('')
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load admin console.')
    } finally {
      setLoading(false)
    }
  }

  const toggleUser = async (u) => {
    try {
      await adminService.updateUserStatus(u.UserID, !u.IsActive)
      setNotice(`Updated user ${u.FullName}`)
      await loadAll()
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to update user.')
    }
  }

  const toggleSellerVerify = async (s) => {
    try {
      await adminService.verifySeller(s.UserID, !s.IsVerified)
      setNotice(`Updated seller verification for ${s.FullName}`)
      await loadAll()
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to verify seller.')
    }
  }

  const toggleProduct = async (p) => {
    try {
      await adminService.moderateProduct(p.ProductID, !p.IsActive)
      setNotice(`Updated product "${p.ProductName}"`)
      await loadAll()
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to moderate product.')
    }
  }

  const handleCreateCategory = async (e) => {
    e.preventDefault()
    try {
      await adminService.createCategory(newCat)
      setNewCat({ CategoryName: '', CategoryNameOromoo: '', CategoryNameAmharic: '' })
      setNotice('✅ Category created')
      await loadAll()
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create category.')
    }
  }

  const handleResolveReport = async (id, status) => {
    try {
      await adminService.resolveReport(id, status)
      setNotice(`Report marked ${status}`)
      await loadAll()
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to update report.')
    }
  }

  if (!isAdmin) {
    return (
      <div className="container" style={{ padding: '4rem 0', textAlign: 'center' }}>
        <div className="card" style={{ maxWidth: '520px', margin: '0 auto', padding: '3rem' }}>
          <h2>Administrator Access Required</h2>
          <p>Sign in with an administrator account to manage the marketplace.</p>
          <Link to="/dashboard"><button style={{ marginTop: '1rem' }}>Go to Dashboard</button></Link>
        </div>
      </div>
    )
  }

  if (loading) return <Loader />

  return (
    <div className="container" style={{ padding: '2rem 0', minHeight: '80vh' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.5rem' }}>
        <h1 style={{ marginBottom: 0 }}>🛡️ BIDORA Admin Console</h1>
        <Link to="/dashboard"><button className="outline">Product Dashboard</button></Link>
      </div>

      {notice && <div className="alert success" style={{ marginBottom: '1rem' }}>{notice}</div>}
      {error && <div className="alert error" style={{ marginBottom: '1rem' }}>{error}</div>}

      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1.5rem' }}>
        {['overview', 'users', 'sellers', 'products', 'categories', 'orders', 'reports', 'logs'].map((tName) => (
          <button
            key={tName}
            className={tab === tName ? '' : 'outline'}
            style={{ textTransform: 'capitalize', padding: '0.5rem 1rem' }}
            onClick={() => setTab(tName)}
          >
            {tName}
          </button>
        ))}
      </div>

      {tab === 'overview' && stats && (
        <div className="dashboard-grid">
          <div className="dashboard-card"><h3>Users</h3><div style={{ fontSize: '2rem', fontWeight: '700' }}>{stats.totalUsers}</div><p>{stats.activeUsers} active</p></div>
          <div className="dashboard-card"><h3>Products</h3><div style={{ fontSize: '2rem', fontWeight: '700' }}>{stats.activeProducts}</div><p>{stats.totalProducts} total listings</p></div>
          <div className="dashboard-card"><h3>Orders</h3><div style={{ fontSize: '2rem', fontWeight: '700' }}>{stats.totalOrders}</div><p>{stats.totalOrderVolume} ETB volume</p></div>
          <div className="dashboard-card"><h3>Payments</h3><div style={{ fontSize: '2rem', fontWeight: '700' }}>{stats.totalRevenue} ETB</div><p>{stats.completedPayments} paid</p></div>
          <div className="dashboard-card"><h3>Auctions</h3><div style={{ fontSize: '2rem', fontWeight: '700' }}>{stats.activeAuctions}</div><p>{stats.totalAuctions} total</p></div>
          <div className="dashboard-card"><h3>Pending Reports</h3><div style={{ fontSize: '2rem', fontWeight: '700', color: 'var(--danger)' }}>{stats.pendingReports}</div></div>
        </div>
      )}

      {tab === 'users' && (
        <div className="card" style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead><tr style={{ borderBottom: '2px solid var(--gray-200)', textAlign: 'left' }}><th style={{ padding: '0.6rem' }}>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.UserID} style={{ borderBottom: '1px solid var(--gray-100)' }}>
                  <td style={{ padding: '0.6rem' }}>{u.FullName}</td>
                  <td>{u.Email}</td>
                  <td>{u.RoleName}</td>
                  <td><span className={`badge ${u.IsActive ? 'success' : 'danger'}`}>{u.IsActive ? 'Active' : 'Suspended'}</span></td>
                  <td><button className="outline" style={{ padding: '0.3rem 0.7rem' }} onClick={() => toggleUser(u)}>{u.IsActive ? 'Suspend' : 'Activate'}</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'sellers' && (
        <div className="card" style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead><tr style={{ borderBottom: '2px solid var(--gray-200)', textAlign: 'left' }}><th style={{ padding: '0.6rem' }}>Seller</th><th>Business</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              {sellers.map((s) => (
                <tr key={s.UserID} style={{ borderBottom: '1px solid var(--gray-100)' }}>
                  <td style={{ padding: '0.6rem' }}>{s.FullName} ({s.Email})</td>
                  <td>{s.BusinessName || 'Store'}</td>
                  <td><span className={`badge ${s.IsVerified ? 'success' : 'warning'}`}>{s.IsVerified ? 'Verified' : 'Pending'}</span></td>
                  <td><button className="outline" style={{ padding: '0.3rem 0.7rem' }} onClick={() => toggleSellerVerify(s)}>{s.IsVerified ? 'Unverify' : 'Verify'}</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'products' && (
        <div className="card" style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead><tr style={{ borderBottom: '2px solid var(--gray-200)', textAlign: 'left' }}><th style={{ padding: '0.6rem' }}>Product</th><th>Seller</th><th>Price</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.ProductID} style={{ borderBottom: '1px solid var(--gray-100)' }}>
                  <td style={{ padding: '0.6rem' }}>{p.ProductName}</td>
                  <td>{p.SellerName}</td>
                  <td>{p.Price} ETB</td>
                  <td><span className={`badge ${p.IsActive ? 'success' : 'danger'}`}>{p.IsActive ? 'Active' : 'Hidden'}</span></td>
                  <td><button className="outline" style={{ padding: '0.3rem 0.7rem' }} onClick={() => toggleProduct(p)}>{p.IsActive ? 'Hide' : 'Approve'}</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'categories' && (
        <div className="card">
          <form onSubmit={handleCreateCategory} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr auto', gap: '0.75rem', marginBottom: '1.5rem' }}>
            <input type="text" placeholder="English Name *" required value={newCat.CategoryName} onChange={(e) => setNewCat({ ...newCat, CategoryName: e.target.value })} />
            <input type="text" placeholder="Afaan Oromoo Name" value={newCat.CategoryNameOromoo} onChange={(e) => setNewCat({ ...newCat, CategoryNameOromoo: e.target.value })} />
            <input type="text" placeholder="Amharic Name" value={newCat.CategoryNameAmharic} onChange={(e) => setNewCat({ ...newCat, CategoryNameAmharic: e.target.value })} />
            <button type="submit">+ Add Category</button>
          </form>
          {categories.map((c) => (
            <div key={c.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.6rem 0', borderBottom: '1px solid var(--gray-100)' }}>
              <span><strong>{c.CategoryName || c.name}</strong> {c.CategoryNameOromoo ? `• ${c.CategoryNameOromoo}` : ''} {c.CategoryNameAmharic ? `• ${c.CategoryNameAmharic}` : ''}</span>
              <button className="danger outline" style={{ padding: '0.25rem 0.6rem' }} onClick={() => adminService.deleteCategory(c.id).then(loadAll)}>Deactivate</button>
            </div>
          ))}
        </div>
      )}

      {tab === 'orders' && (
        <div className="card" style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead><tr style={{ borderBottom: '2px solid var(--gray-200)', textAlign: 'left' }}><th style={{ padding: '0.6rem' }}>Order #</th><th>Buyer</th><th>Seller</th><th>Total</th><th>Order</th><th>Payment</th></tr></thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.OrderID} style={{ borderBottom: '1px solid var(--gray-100)' }}>
                  <td style={{ padding: '0.6rem' }}>{o.OrderNumber}</td>
                  <td>{o.BuyerName}</td>
                  <td>{o.SellerName}</td>
                  <td>{o.TotalAmount} ETB</td>
                  <td>{o.OrderStatus}</td>
                  <td>{o.PaymentStatus}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'reports' && (
        <div className="card">
          {reports.length === 0 ? <p>No reports submitted.</p> : reports.map((r) => (
            <div key={r.ReportID} style={{ padding: '1rem 0', borderBottom: '1px solid var(--gray-200)', display: 'flex', justifyContent: 'space-between', gap: '1rem' }}>
              <div>
                <strong>{r.ReportType}</strong> by {r.ReporterName} {r.ProductName ? `on "${r.ProductName}"` : ''}
                <p style={{ marginBottom: '0.25rem' }}>{r.ReportReason}</p>
                <span className="badge primary">{r.ReportStatus}</span>
              </div>
              {r.ReportStatus === 'Pending' && (
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                  <button onClick={() => handleResolveReport(r.ReportID, 'Resolved')}>Resolve</button>
                  <button className="outline" onClick={() => handleResolveReport(r.ReportID, 'Dismissed')}>Dismiss</button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {tab === 'logs' && (
        <div className="card">
          {logs.length === 0 ? <p>No administrative logs recorded yet.</p> : logs.map((l) => (
            <div key={l.LogID} style={{ padding: '0.6rem 0', borderBottom: '1px solid var(--gray-100)', fontSize: '0.9rem' }}>
              <strong>{l.ActionType}</strong> by {l.AdminName} — {l.Description} ({new Date(l.CreatedAt).toLocaleString()})
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default AdminDashboard
