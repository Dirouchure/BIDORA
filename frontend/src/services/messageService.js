import api from './api'

const messageService = {
  getInbox: async (unreadOnly = false) => {
    const response = await api.get('/messages/inbox', { params: { unreadOnly } })
    return response.data
  },

  getSent: async () => {
    const response = await api.get('/messages/sent')
    return response.data
  },

  getContacts: async () => {
    const response = await api.get('/messages/contacts')
    return response.data
  },

  getConversation: async (userId) => {
    const response = await api.get(`/messages/conversation/${userId}`)
    return response.data
  },

  sendMessage: async (payload) => {
    const response = await api.post('/messages', payload)
    return response.data
  },

  replyMessage: async (messageId, messageText) => {
    const response = await api.post(`/messages/${messageId}/reply`, { messageText })
    return response.data
  },

  markAsRead: async (messageId) => {
    const response = await api.put(`/messages/${messageId}/read`)
    return response.data
  }
}

export default messageService
