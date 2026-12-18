import api from './api'

const adminService = {
  getStats: async () => (await api.get('/admin/stats')).data,
  getUsers: async () => (await api.get('/admin/users')).data,
  updateUserStatus: async (id, isActive) => (await api.put(`/admin/users/${id}/status`, { isActive })).data,
  getSellers: async () => (await api.get('/admin/sellers')).data,
  verifySeller: async (id, isVerified) => (await api.put(`/admin/sellers/${id}/verify`, { isVerified })).data,
  getProducts: async () => (await api.get('/admin/products')).data,
  moderateProduct: async (id, isActive) => (await api.put(`/admin/products/${id}/status`, { isActive })).data,
  getOrders: async () => (await api.get('/admin/orders')).data,
  getReports: async () => (await api.get('/admin/reports')).data,
  submitReport: async (payload) => (await api.post('/admin/reports', payload)).data,
  resolveReport: async (id, status, adminNotes = '') =>
    (await api.put(`/admin/reports/${id}`, { status, adminNotes })).data,
  getLogs: async () => (await api.get('/admin/logs')).data,
  createCategory: async (payload) => (await api.post('/categories', payload)).data,
  updateCategory: async (id, payload) => (await api.put(`/categories/${id}`, payload)).data,
  deleteCategory: async (id) => (await api.delete(`/categories/${id}`)).data
}

export default adminService
