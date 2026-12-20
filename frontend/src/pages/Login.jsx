import { useState } from 'react'
import { useNavigate, useSearchParams, Link } from 'react-router-dom'
import { useLanguage } from '../contexts/LanguageContext'
import authService from '../services/authService'
import './Login.css'

function Login() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const redirectTo = searchParams.get('redirect')
  const { t } = useLanguage()
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [rememberMe, setRememberMe] = useState(false)

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    })
    setError('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    if (!formData.email || !formData.password) {
      setError('Please enter both email and password')
      setLoading(false)
      return
    }

    try {
      const response = await authService.login(formData.email, formData.password)
      // Store remember me preference
      if (rememberMe) {
        localStorage.setItem('rememberMe', 'true')
      }
      
      // Redirect to requested page or based on user role
      const user = response.user || response.data?.user
      const roles = Array.isArray(user?.roles) ? user.roles : []
      const userRole = (user?.role || roles[0] || 'buyer').toLowerCase()

      if (redirectTo && redirectTo.startsWith('/')) {
        navigate(redirectTo)
      } else if (userRole === 'admin') {
        navigate('/admin')
      } else if (userRole === 'seller') {
        navigate('/seller/dashboard')
      } else if (userRole === 'delivery_provider') {
        navigate('/delivery')
      } else {
        navigate('/products')
      }
    } catch (err) {
      console.error('❌ Login error:', err)
      setError(err.response?.data?.error || err.response?.data?.details || 'Invalid email or password. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  // Demo credentials quick login
  const handleDemoLogin = (role) => {
    setError('')
    if (role === 'buyer') {
      setFormData({ email: 'buyer@bidora.com', password: 'test123' })
    } else if (role === 'seller') {
      setFormData({ email: 'seller@bidora.com', password: 'test123' })
    } else if (role === 'admin') {
      setFormData({ email: 'admin@bidora.com', password: 'test123' })
    }
  }

  return (
    <div className="login-page">
      <div className="login-container">
        <div className="login-header">
          <div className="logo-container">
            <span className="logo-icon">🛍️</span>
            <h1>BIDORA</h1>
          </div>
          <p className="subtitle">Welcome Back!</p>
        </div>

        <div className="login-card">
          <h2>{t('auth.login_title')}</h2>
          <p className="welcome-text">{t('common.welcome')}</p>
          
          {error && (
            <div className="alert alert-error">
              <span className="alert-icon">⚠️</span>
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="login-form">
            <div className="form-group">
              <label htmlFor="email">
                <span className="label-icon">✉️</span>
                {t('auth.email')}
              </label>
              <input
                type="email"
                id="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="your@email.com"
                required
                disabled={loading}
                className="form-input"
                autoComplete="email"
              />
            </div>

            <div className="form-group">
              <label htmlFor="password">
                <span className="label-icon">🔒</span>
                {t('auth.password')}
              </label>
              <input
                type="password"
                id="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                placeholder="Enter your password"
                required
                disabled={loading}
                className="form-input"
                autoComplete="current-password"
              />
            </div>

            <div className="form-options">
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  disabled={loading}
                />
                <span>{t('auth.remember_me')}</span>
              </label>
              <Link to="/forgot-password" className="forgot-link">
                {t('auth.forgot_password')}
              </Link>
            </div>

            <button type="submit" disabled={loading} className="submit-btn">
              {loading ? (
                <>
                  <span className="spinner"></span>
                  {t('common.loading')}
                </>
              ) : (
                <>
                  <span>{t('auth.sign_in')}</span>
                  <span className="btn-icon">→</span>
                </>
              )}
            </button>

            <div className="form-footer">
              <p>
                {t('auth.dont_have_account')}
                <Link to="/register" className="register-link">{t('auth.create_one')}</Link>
              </p>
            </div>
          </form>

          <div className="demo-credentials">
            <p className="demo-title">{t('auth.demo_account')}</p>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', justifyContent: 'center' }}>
              <button
                type="button"
                className="demo-btn"
                onClick={() => handleDemoLogin('buyer')}
                disabled={loading}
              >
                🛒 Buyer
              </button>
              <button
                type="button"
                className="demo-btn"
                onClick={() => handleDemoLogin('seller')}
                disabled={loading}
              >
                🏪 Seller
              </button>
              <button
                type="button"
                className="demo-btn"
                onClick={() => handleDemoLogin('admin')}
                disabled={loading}
              >
                🛡️ Admin
              </button>
            </div>
            <p className="demo-info">buyer@bidora.com / seller@bidora.com / admin@bidora.com (password: test123)</p>
          </div>
        </div>

        <div className="login-benefits">
          <div className="benefit-item">
            <span className="benefit-icon">⚡</span>
            <span>Fast & secure</span>
          </div>
          <div className="benefit-item">
            <span className="benefit-icon">🌍</span>
            <span>Multilingual</span>
          </div>
          <div className="benefit-item">
            <span className="benefit-icon">💎</span>
            <span>Premium features</span>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Login
