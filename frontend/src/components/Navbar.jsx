import { useState, useEffect } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useLanguage } from '../contexts/LanguageContext'
import authService from '../services/authService'
import notificationService from '../services/notificationService'
import LanguageSwitcher from './LanguageSwitcher'

function Navbar() {
  const location = useLocation()
  const navigate = useNavigate()
  const { t } = useLanguage()

  const isAuthenticated = authService.isAuthenticated()
  const user = authService.getUser()
  const role = (user?.role || '').toLowerCase()
  const isSellerOrAdmin = role === 'seller' || role === 'admin'
  const isAdmin = role === 'admin'
  const isDelivery = role === 'delivery_provider'

  const [unread, setUnread] = useState(0)

  useEffect(() => {
    if (!isAuthenticated) {
      setUnread(0)
      return
    }
    notificationService
      .getUnreadCount()
      .then((res) => setUnread(res.unread || 0))
      .catch(() => {})
  }, [isAuthenticated, location.pathname])

  const isActive = (path) => location.pathname === path

  const handleLogout = () => {
    authService.logout()
    navigate('/login')
  }

  return (
    <nav className="navbar">
      <div className="navbar-container">
        <div className="navbar-brand">
          <Link to="/">🛍️ BIDORA</Link>
        </div>
        <ul className="navbar-menu" style={{ gap: '0.75rem', flexWrap: 'wrap' }}>
          <li>
            <Link to="/" className={isActive('/') ? 'active' : ''}>
              {t('nav.home')}
            </Link>
          </li>
          <li>
            <Link to="/products" className={isActive('/products') ? 'active' : ''}>
              {t('nav.products')}
            </Link>
          </li>
          <li>
            <Link to="/auctions" className={isActive('/auctions') ? 'active' : ''}>
              {t('nav.auctions')}
            </Link>
          </li>
          <li>
            <Link to="/live-shopping" className={isActive('/live-shopping') ? 'active' : ''}>
              📺 {t('nav.live_shopping')}
            </Link>
          </li>
          {isAuthenticated && (
            <>
              <li>
                <Link
                  to="/dashboard"
                  className={isActive('/dashboard') || isActive('/seller/dashboard') ? 'active' : ''}
                >
                  {t('nav.dashboard')}
                </Link>
              </li>
              <li>
                <Link to="/orders" className={isActive('/orders') ? 'active' : ''}>
                  {t('nav.orders')}
                </Link>
              </li>
              <li>
                <Link to="/messages" className={isActive('/messages') ? 'active' : ''}>
                  💬
                </Link>
              </li>
              <li>
                <Link to="/notifications" className={isActive('/notifications') ? 'active' : ''}>
                  🔔{unread > 0 ? ` (${unread})` : ''}
                </Link>
              </li>
              <li>
                <Link to="/profile" className={isActive('/profile') ? 'active' : ''}>
                  👤
                </Link>
              </li>
            </>
          )}
          {isSellerOrAdmin && (
            <li>
              <Link to="/add-product" className={isActive('/add-product') ? 'active' : ''}>
                + {t('nav.add_product')}
              </Link>
            </li>
          )}
          {isDelivery && (
            <li>
              <Link to="/delivery" className={isActive('/delivery') ? 'active' : ''}>
                🚚 {t('nav.delivery')}
              </Link>
            </li>
          )}
          {isAdmin && (
            <li>
              <Link to="/admin" className={location.pathname.startsWith('/admin') ? 'active' : ''}>
                🛡️ {t('nav.admin')}
              </Link>
            </li>
          )}
          <li>
            <LanguageSwitcher />
          </li>
          <li>
            <Link to="/cart" className={isActive('/cart') ? 'active' : ''}>
              <button className="outline" style={{ padding: '0.45rem 0.85rem' }}>
                🛒 {t('nav.cart')}
              </button>
            </Link>
          </li>
          {isAuthenticated ? (
            <li>
              <button className="outline" style={{ padding: '0.45rem 0.85rem' }} onClick={handleLogout}>
                {t('nav.logout')}
              </button>
            </li>
          ) : (
            <>
              <li>
                <Link to="/login">
                  <button className="outline" style={{ padding: '0.45rem 0.85rem' }}>{t('nav.login')}</button>
                </Link>
              </li>
              <li>
                <Link to="/register">
                  <button style={{ padding: '0.45rem 0.85rem' }}>{t('nav.register')}</button>
                </Link>
              </li>
            </>
          )}
        </ul>
      </div>
    </nav>
  )
}

export default Navbar
