import api from './api'

const orderService = {
  getUserOrders: async () => {
    const response = await api.get('/orders')
    return response.data
  },

  getSellerOrders: async () => {
    const response = await api.get('/orders/seller')
    return response.data
  },

  getOrderById: async (orderId) => {
    const response = await api.get(`/orders/${orderId}`)
    return response.data
  },

  createOrder: async (orderData) => {
    const response = await api.post('/orders', orderData)
    return response.data
  },

  updateOrderStatus: async (orderId, status) => {
    const response = await api.put(`/orders/${orderId}/status`, { status })
    return response.data
  },

  cancelOrder: async (orderId) => {
    const response = await api.post(`/orders/${orderId}/cancel`)
    return response.data
  }
}

export default orderService
