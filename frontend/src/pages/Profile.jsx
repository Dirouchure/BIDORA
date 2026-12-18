import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useLanguage } from '../contexts/LanguageContext'
import authService from '../services/authService'
import Loader from '../components/Loader'

function Profile() {
  const { changeLanguage } = useLanguage()
  const isAuthenticated = authService.isAuthenticated()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const [profile, setProfile] = useState({
    fullName: '',
    email: '',
    phoneNumber: '',
    preferredLanguage: 'en',
    role: 'buyer'
  })

  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  })

  useEffect(() => {
    if (!isAuthenticated) {
      setLoading(false)
      return
    }
    authService
      .getCurrentUser()
      .then((res) => {
        if (res.user) {
          setProfile({
            fullName: res.user.fullName || '',
            email: res.user.email || '',
            phoneNumber: res.user.phoneNumber || '',
            preferredLanguage: res.user.preferredLanguage || 'en',
            role: res.user.role || 'buyer'
          })
        }
      })
      .catch(() => {
        const local = authService.getUser()
        if (local) {
          setProfile({
            fullName: local.fullName || '',
            email: local.email || '',
            phoneNumber: local.phoneNumber || '',
            preferredLanguage: local.preferredLanguage || 'en',
            role: local.role || 'buyer'
          })
        }
      })
      .finally(() => setLoading(false))
  }, [isAuthenticated])

  const handleProfileSave = async (e) => {
    e.preventDefault()
    try {
      setError('')
      setNotice('')
      await authService.updateProfile({
        fullName: profile.fullName,
        phoneNumber: profile.phoneNumber,
        preferredLanguage: profile.preferredLanguage
      })
      changeLanguage(profile.preferredLanguage)
      setNotice('✅ Profile updated successfully!')
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to update profile.')
    }
  }

  const handlePasswordChange = async (e) => {
    e.preventDefault()
    if (passwords.newPassword !== passwords.confirmPassword) {
      setError('New passwords do not match.')
      return
    }
    try {
      setError('')
      setNotice('')
      await authService.changePassword({
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword
      })
      setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' })
      setNotice('✅ Password changed successfully!')
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to change password.')
    }
  }

  if (!isAuthenticated) {
    return (
      <div className="container" style={{ padding: '4rem 0', textAlign: 'center' }}>
        <div className="card" style={{ maxWidth: '500px', margin: '0 auto', padding: '3rem' }}>
          <h2>Sign In to Manage Your Profile</h2>
          <Link to="/login"><button style={{ marginTop: '1rem' }}>Sign In</button></Link>
        </div>
      </div>
    )
  }

  if (loading) return <Loader />

  return (
    <div className="container" style={{ padding: '2rem 0', maxWidth: '900px' }}>
      <h1 style={{ marginBottom: '1.5rem' }}>👤 Account Profile & Settings</h1>

      {notice && <div className="alert success" style={{ marginBottom: '1rem' }}>{notice}</div>}
      {error && <div className="alert error" style={{ marginBottom: '1rem' }}>{error}</div>}

      <div className="grid grid-cols-2" style={{ gap: '2rem', alignItems: 'start' }}>
        <div className="card">
          <h2 style={{ marginBottom: '1rem' }}>Personal Details</h2>
          <form onSubmit={handleProfileSave} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div className="form-group">
              <label>Full Name *</label>
              <input
                type="text"
                required
                value={profile.fullName}
                onChange={(e) => setProfile({ ...profile, fullName: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>Email</label>
              <input type="email" value={profile.email} disabled />
            </div>
            <div className="form-group">
              <label>Phone Number</label>
              <input
                type="tel"
                value={profile.phoneNumber}
                onChange={(e) => setProfile({ ...profile, phoneNumber: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>Preferred Language</label>
              <select
                value={profile.preferredLanguage}
                onChange={(e) => setProfile({ ...profile, preferredLanguage: e.target.value })}
              >
                <option value="en">English</option>
                <option value="om">Afaan Oromoo</option>
                <option value="am">አማርኛ (Amharic)</option>
              </select>
            </div>
            <div className="form-group">
              <label>Role</label>
              <input type="text" value={profile.role} disabled style={{ textTransform: 'capitalize' }} />
            </div>
            <button type="submit">Save Profile</button>
          </form>
        </div>

        <div className="card">
          <h2 style={{ marginBottom: '1rem' }}>Change Password</h2>
          <form onSubmit={handlePasswordChange} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div className="form-group">
              <label>Current Password *</label>
              <input
                type="password"
                required
                value={passwords.currentPassword}
                onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>New Password *</label>
              <input
                type="password"
                minLength={6}
                required
                value={passwords.newPassword}
                onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>Confirm New Password *</label>
              <input
                type="password"
                minLength={6}
                required
                value={passwords.confirmPassword}
                onChange={(e) => setPasswords({ ...passwords, confirmPassword: e.target.value })}
              />
            </div>
            <button type="submit">Update Password</button>
          </form>
        </div>
      </div>
    </div>
  )
}

export default Profile
