import { Outlet } from 'react-router-dom'

function AuthLayout() {
  return (
    <div className="auth-layout">
      <div className="auth-container animate-fade-in">
        <div className="auth-header">
          <h1>🛍️ BIDORA</h1>
          <p style={{color: 'var(--text-secondary)'}}>Your Bilingual Marketplace</p>
        </div>
        <Outlet />
      </div>
    </div>
  )
}

export default AuthLayout
