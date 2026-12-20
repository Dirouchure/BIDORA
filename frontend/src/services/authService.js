import api from './api'

const authService = {
  async login(email, password) {
    const response = await api.post('/auth/login', { email, password })

    const token = response.data.token || response.data.data?.token
    const user = response.data.user || response.data.data?.user

    if (token) {
      localStorage.setItem('token', token)
    }

    if (user) {
      const roles = Array.isArray(user.roles) ? user.roles : []
      localStorage.setItem('user', JSON.stringify({
        ...user,
        roles,
        role: user.role || roles[0] || 'buyer',
        userId: user.userId || user.user_id,
        fullName: user.fullName || user.full_name
      }))
    }

    return response.data
  },

  async register(userData) {
    const response = await api.post('/auth/register', userData)
    return response.data
  },

  async logout() {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
  },

  async getCurrentUser() {
    const response = await api.get('/auth/me')
    if (response.data?.user) {
      localStorage.setItem('user', JSON.stringify(response.data.user))
    }
    return response.data
  },

  async updateProfile(userData) {
    const response = await api.put('/auth/profile', userData)
    if (response.data?.user) {
      localStorage.setItem('user', JSON.stringify(response.data.user))
    }
    return response.data
  },

  async changePassword(data) {
    const response = await api.put('/auth/password', data)
    return response.data
  },

  async forgotPassword(email) {
    const response = await api.post('/auth/forgot-password', { email })
    return response.data
  },

  async resetPassword(data) {
    const response = await api.post('/auth/reset-password', data)
    return response.data
  },

  async becomeSeller() {
    const response = await api.post('/auth/become-seller')
    if (response.data?.token) {
      localStorage.setItem('token', response.data.token)
    }
    if (response.data?.user) {
      localStorage.setItem('user', JSON.stringify(response.data.user))
    }
    return response.data
  },

  isAuthenticated() {
    return !!localStorage.getItem('token')
  },

  getUser() {
    const user = localStorage.getItem('user')
    if (!user) return null

    try {
      const parsed = JSON.parse(user)
      const roles = Array.isArray(parsed.roles) ? parsed.roles : []
      return {
        ...parsed,
        roles,
        role: parsed.role || roles[0] || 'buyer'
      }
    } catch {
      localStorage.removeItem('user')
      return null
    }
  }
}

export default authService
