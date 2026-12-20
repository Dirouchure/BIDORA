import { Navigate } from 'react-router-dom'

function ProtectedRoute({ children, requiredRole }) {
  let user = null
  try {
    user = JSON.parse(localStorage.getItem('user') || 'null')
  } catch {
    localStorage.removeItem('user')
  }
  const token = localStorage.getItem('token')

  if (!token || !user) {
    return <Navigate to="/login" replace />
  }

  const roles = Array.isArray(user.roles) ? user.roles : (user.role ? [user.role] : [])
  if (requiredRole && !roles.includes(requiredRole)) {
    return <Navigate to="/" replace />
  }

  return children
}

export default ProtectedRoute
