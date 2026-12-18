import api from './api'

const reviewService = {
  getProductReviews: async (productId) => {
    const response = await api.get(`/reviews/product/${productId}`)
    return response.data
  },

  getPendingReviews: async () => {
    const response = await api.get('/reviews/pending')
    return response.data
  },

  createReview: async (payload) => {
    const response = await api.post('/reviews', payload)
    return response.data
  },

  markHelpful: async (reviewId) => {
    const response = await api.post(`/reviews/${reviewId}/helpful`)
    return response.data
  }
}

export default reviewService
