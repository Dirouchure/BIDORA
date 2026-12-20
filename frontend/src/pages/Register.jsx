import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useLanguage } from '../contexts/LanguageContext'
import authService from '../services/authService'
import './Register.css'

function Register() {
  const navigate = useNavigate()
  const { t } = useLanguage()
  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    language: 'en',
    role: 'buyer'
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [passwordStrength, setPasswordStrength] = useState('')

  const checkPasswordStrength = (password) => {
    if (password.length === 0) return ''
    if (password.length < 8) return 'weak'
    if (password.length < 10) return 'medium'
    if (password.length >= 10 && /[A-Z]/.test(password) && /[0-9]/.test(password)) return 'strong'
    return 'medium'
  }

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData({
      ...formData,
      [name]: value
    })
    setError('')
    
    if (name === 'password') {
      setPasswordStrength(checkPasswordStrength(value))
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    // Validation
    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match')
      return
    }

    if (formData.password.length < 8) {
      setError('Password must be at least 8 characters')
      return
    }

    if (!formData.phone || formData.phone.trim() === '') {
      setError('Phone number is required')
      return
    }

    setLoading(true)

    try {
      const registerData = { ...formData }
      delete registerData.confirmPassword
      const response = await authService.register(registerData)
      
      console.log('✅ Registration successful:', response)
      setSuccess(true)
      
      setTimeout(() => {
        navigate('/login')
      }, 2000)
    } catch (err) {
      console.error('❌ Registration error:', err)
      setError(err.response?.data?.error || err.response?.data?.details || 'Registration failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  if (success) {
    return (
      <div className="register-page">
        <div className="register-container success-container">
          <div className="success-icon">✓</div>
          <h2>Account Created Successfully!</h2>
          <p>Redirecting to login page...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="register-page">
      <div className="register-container">
        <div className="register-header">
          <div className="logo-container">
            <span className="logo-icon">🛍️</span>
            <h1>BIDORA</h1>
          </div>
          <p className="subtitle">Your Bilingual Marketplace</p>
        </div>

        <div className="register-card">
          <h2>{t('auth.register_title')}</h2>
          <p className="welcome-text">Join thousands of buyers and sellers</p>
          
          {error && (
            <div className="alert alert-error">
              <span className="alert-icon">⚠️</span>
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="register-form">
            <div className="form-group">
              <label htmlFor="full_name">
                <span className="label-icon">👤</span>
                {t('auth.full_name')} *
              </label>
              <input
                type="text"
                id="full_name"
                name="full_name"
                value={formData.full_name}
                onChange={handleChange}
                placeholder="Diro Uchure"
                required
                disabled={loading}
                className="form-input"
              />
            </div>

            <div className="form-group">
              <label htmlFor="email">
                <span className="label-icon">✉️</span>
                {t('auth.email')} *
              </label>
              <input
                type="email"
                id="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="diro@bidora.com"
                required
                disabled={loading}
                className="form-input"
              />
            </div>

            <div className="form-group">
              <label htmlFor="phone">
                <span className="label-icon">📱</span>
                {t('auth.phone_number')} *
              </label>
              <input
                type="tel"
                id="phone"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                placeholder="+251911223344"
                required
                disabled={loading}
                className="form-input"
              />
            </div>

            <div className="form-group">
              <label htmlFor="password">
                <span className="label-icon">🔒</span>
                {t('auth.password')} *
              </label>
              <input
                type="password"
                id="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                placeholder="At least 8 characters"
                required
                disabled={loading}
                minLength={6}
                className="form-input"
              />
              {passwordStrength && (
                <div className={`password-strength ${passwordStrength}`}>
                  <div className="strength-bar">
                    <div className="strength-fill"></div>
                  </div>
                  <span className="strength-text">
                    {passwordStrength === 'weak' && '🔴 Weak'}
                    {passwordStrength === 'medium' && '🟡 Medium'}
                    {passwordStrength === 'strong' && '🟢 Strong'}
                  </span>
                </div>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="confirmPassword">
                <span className="label-icon">🔒</span>
                {t('auth.confirm_password')} *
              </label>
              <input
                type="password"
                id="confirmPassword"
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleChange}
                placeholder="Confirm your password"
                required
                disabled={loading}
                className="form-input"
              />
            </div>

            <div className="form-row">
              <div className="form-group half">
                <label htmlFor="language">
                  <span className="label-icon">🌍</span>
                  {t('auth.preferred_language')}
                </label>
                <select
                  id="language"
                  name="language"
                  value={formData.language}
                  onChange={handleChange}
                  disabled={loading}
                  className="form-select"
                >
                  <option value="en">English</option>
                  <option value="om">Afaan Oromoo (Oromoo)</option>
                  <option value="am">አማርኛ (Amharic)</option>
                </select>
              </div>

              <div className="form-group half">
                <label htmlFor="role">
                  <span className="label-icon">🎯</span>
                  {t('auth.i_want_to')}
                </label>
                <select
                  id="role"
                  name="role"
                  value={formData.role}
                  onChange={handleChange}
                  disabled={loading}
                  className="form-select"
                >
                  <option value="buyer">{t('auth.buy_products')}</option>
                  <option value="seller">{t('auth.sell_products')}</option>
                  <option value="delivery_provider">Deliver Orders (Delivery Provider)</option>
                </select>
              </div>
            </div>

            <button type="submit" disabled={loading} className="submit-btn">
              {loading ? (
                <>
                  <span className="spinner"></span>
                  Creating Account...
                </>
              ) : (
                <>
                  <span>{t('auth.create_account')}</span>
                  <span className="btn-icon">→</span>
                </>
              )}
            </button>

            <div className="form-footer">
              <p>
                {t('auth.already_have_account')}
                <Link to="/login" className="login-link">{t('auth.login_here')}</Link>
              </p>
            </div>
          </form>
        </div>

        <div className="register-benefits">
          <div className="benefit-item">
            <span className="benefit-icon">✨</span>
            <span>Free to join</span>
          </div>
          <div className="benefit-item">
            <span className="benefit-icon">🔒</span>
            <span>Secure transactions</span>
          </div>
          <div className="benefit-item">
            <span className="benefit-icon">🌍</span>
            <span>Bilingual support</span>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Register
