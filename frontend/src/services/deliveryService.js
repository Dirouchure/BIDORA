import api from './api'

const deliveryService = {
  getProviders: async () => {
    const response = await api.get('/deliveries/providers')
    return response.data
  },

  assignDelivery: async (payload) => {
    const response = await api.post('/deliveries', payload)
    return response.data
  },

  getAssignedDeliveries: async () => {
    const response = await api.get('/deliveries/assigned')
    return response.data
  },

  updateStatus: async (deliveryId, status, note = '') => {
    const response = await api.put(`/deliveries/${deliveryId}/status`, { status, note })
    return response.data
  },

  trackOrder: async (orderId) => {
    const response = await api.get(`/deliveries/order/${orderId}`)
    return response.data
  },

  confirmReceipt: async (deliveryId) => {
    const response = await api.post(`/deliveries/${deliveryId}/confirm`)
    return response.data
  }
}

export default deliveryService
