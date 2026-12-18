import api from './api'

const liveShoppingService = {
  async getSessions(params = {}) {
    const response = await api.get('/live-shopping/sessions', { params })
    return response.data.data
  },

  async getSession(id) {
    const response = await api.get(`/live-shopping/${id}`)
    return response.data.data
  },

  async createSession(sessionData) {
    const response = await api.post('/live-shopping', sessionData)
    return response.data
  },

  async startSession(id) {
    const response = await api.post(`/live-shopping/${id}/start`)
    return response.data
  },

  async endSession(id) {
    const response = await api.post(`/live-shopping/${id}/end`)
    return response.data
  },

  async updateViewerPresence(id, action, viewerId) {
    const response = await api.post(`/live-shopping/${id}/viewers`, { action, viewerId })
    return response.data.data
  }
}

export default liveShoppingService
