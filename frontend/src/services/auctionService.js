import api from './api'

const auctionService = {
  // Get all auctions with optional filters
  getAllAuctions: async (params = {}) => {
    try {
      const response = await api.get('/auctions', { params })
      return response.data
    } catch (error) {
      console.error('Error fetching auctions:', error)
      throw error
    }
  },

  // Get single auction by ID
  getAuctionById: async (id) => {
    try {
      const response = await api.get(`/auctions/${id}`)
      return response.data
    } catch (error) {
      console.error('Error fetching auction:', error)
      throw error
    }
  },

  // Place a bid on an auction
  placeBid: async (auctionId, bidData) => {
    try {
      const response = await api.post(`/auctions/${auctionId}/bids`, bidData)
      return response.data
    } catch (error) {
      console.error('Error placing bid:', error)
      throw error
    }
  },

  // Get bids for an auction
  getAuctionBids: async (auctionId) => {
    try {
      const response = await api.get(`/auctions/${auctionId}/bids`)
      return response.data
    } catch (error) {
      console.error('Error fetching auction bids:', error)
      throw error
    }
  },

  // Get user's active bids
  getUserBids: async () => {
    try {
      const response = await api.get('/auctions/my-bids')
      return response.data
    } catch (error) {
      console.error('Error fetching user bids:', error)
      throw error
    }
  },

  // Create new auction (for sellers)
  createAuction: async (auctionData) => {
    try {
      const response = await api.post('/auctions', auctionData)
      return response.data
    } catch (error) {
      console.error('Error creating auction:', error)
      throw error
    }
  },

  // Update auction
  updateAuction: async (auctionId, auctionData) => {
    try {
      const response = await api.put(`/auctions/${auctionId}`, auctionData)
      return response.data
    } catch (error) {
      console.error('Error updating auction:', error)
      throw error
    }
  },

  // Cancel auction
  cancelAuction: async (auctionId) => {
    try {
      const response = await api.delete(`/auctions/${auctionId}`)
      return response.data
    } catch (error) {
      console.error('Error canceling auction:', error)
      throw error
    }
  }
}

export default auctionService
