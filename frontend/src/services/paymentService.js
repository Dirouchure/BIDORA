import api from './api'

const paymentService = {
  getProviders: async () => {
    const response = await api.get('/payments/providers')
    return response.data
  },

  initiatePayment: async (orderId, provider) => {
    const response = await api.post('/payments/initiate', { orderId, provider })
    return response.data
  },

  verifyPayment: async (reference) => {
    const response = await api.post(`/payments/${reference}/verify`)
    return response.data
  },

  simulatePayment: async (reference, outcome = 'success') => {
    const response = await api.post(`/payments/mock/${reference}/simulate`, { outcome })
    return response.data
  },

  getHistory: async () => {
    const response = await api.get('/payments')
    return response.data
  }
}

export default paymentService
