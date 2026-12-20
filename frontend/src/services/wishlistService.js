import api from './api'

const wishlistService = {
  async list() {
    const response = await api.get('/wishlist')
    return response.data
  },
  async add(productId) {
    const response = await api.post('/wishlist', { productId })
    return response.data
  },
  async remove(productId) {
    const response = await api.delete(`/wishlist/${productId}`)
    return response.data
  }
}

export default wishlistService
