import api from './api'

const notificationService = {
  getNotifications: async (params = {}) => {
    const response = await api.get('/notifications', { params })
    return response.data
  },

  getUnreadCount: async () => {
    const response = await api.get('/notifications/unread-count')
    return response.data
  },

  markRead: async (id) => {
    const response = await api.put(`/notifications/${id}/read`)
    return response.data
  },

  markAllRead: async () => {
    const response = await api.put('/notifications/read-all')
    return response.data
  }
}

export default notificationService
