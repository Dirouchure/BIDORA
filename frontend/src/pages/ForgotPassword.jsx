import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import authService from '../services/authService'

function ForgotPassword() {
  const navigate = useNavigate()
  const [step, setStep] = useState(1)
  const [email, setEmail] = useState('')
  const [token, setToken] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const handleRequest = async (e) => {
    e.preventDefault()
    try {
      setError('')
      const res = await authService.forgotPassword(email)
      setMessage(res.message + (res.resetToken ? ` (Dev Token: ${res.resetToken})` : ''))
      if (res.resetToken) setToken(res.resetToken)
      setStep(2)
    } catch (err) {
      setError(err.response?.data?.error || 'Request failed.')
    }
  }

  const handleReset = async (e) => {
    e.preventDefault()
    try {
      setError('')
      await authService.resetPassword({ email, token, newPassword })
      setMessage('✅ Password reset! Redirecting to login...')
      setTimeout(() => navigate('/login'), 1500)
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to reset password.')
    }
  }

  return (
    <div className="auth-container">
      <div className="auth-header">
        <h1>Reset Password</h1>
        <p>Recover access to your BIDORA account</p>
      </div>

      {message && <div className="alert success" style={{ marginBottom: '1rem' }}>{message}</div>}
      {error && <div className="alert error" style={{ marginBottom: '1rem' }}>{error}</div>}

      {step === 1 ? (
        <form onSubmit={handleRequest} className="auth-form">
          <div className="form-group">
            <label>Account Email *</label>
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="your@email.com" />
          </div>
          <button type="submit">Request Reset Token</button>
          <p><Link to="/login">Back to Login</Link></p>
        </form>
      ) : (
        <form onSubmit={handleReset} className="auth-form">
          <div className="form-group">
            <label>Reset Token *</label>
            <input type="text" required value={token} onChange={(e) => setToken(e.target.value)} />
          </div>
          <div className="form-group">
            <label>New Password *</label>
            <input type="password" minLength={6} required value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
          </div>
          <button type="submit">Reset Password</button>
          <p><Link to="/login">Back to Login</Link></p>
        </form>
      )}
    </div>
  )
}

export default ForgotPassword
