import api from './api'

const cartService = {
  // Get user's cart
  getCart: async () => {
    try {
      const response = await api.get('/cart')
      return response.data
    } catch (error) {
      console.error('Error fetching cart:', error)
      throw error
    }
  },

  // Add item to cart
  addToCart: async (cartData) => {
    try {
      const response = await api.post('/cart', cartData)
      return response.data
    } catch (error) {
      console.error('Error adding to cart:', error)
      throw error
    }
  },

  // Update cart item quantity
  updateCartItem: async (itemId, updateData) => {
    try {
      const response = await api.put(`/cart/${itemId}`, updateData)
      return response.data
    } catch (error) {
      console.error('Error updating cart item:', error)
      throw error
    }
  },

  // Remove item from cart
  removeFromCart: async (itemId) => {
    try {
      const response = await api.delete(`/cart/${itemId}`)
      return response.data
    } catch (error) {
      console.error('Error removing from cart:', error)
      throw error
    }
  },

  // Clear entire cart
  clearCart: async () => {
    try {
      const response = await api.delete('/cart/clear')
      return response.data
    } catch (error) {
      console.error('Error clearing cart:', error)
      throw error
    }
  }
}

export default cartService
