import api from './api'

const DEFAULT_CATEGORIES = [
  { id: 1, name: 'Electronics' },
  { id: 2, name: 'Clothing' },
  { id: 3, name: 'Books' },
  { id: 4, name: 'Home & Garden' },
  { id: 5, name: 'Sports' }
]

const categoryService = {
  // Get all categories
  getAllCategories: async () => {
    try {
      const response = await api.get('/categories')
      return response.data
    } catch (error) {
      console.error('Error fetching categories:', error)
      throw error
    }
  },

  // Get normalized [{ id, name }] categories with safe fallback
  getCategoryOptions: async () => {
    try {
      const data = await categoryService.getAllCategories()
      const list = Array.isArray(data?.categories) ? data.categories : []
      if (list.length === 0) return DEFAULT_CATEGORIES
      return list.map((cat) => ({
        id: cat.id ?? cat.CategoryID ?? cat.category_id,
        name: cat.name ?? cat.CategoryName ?? 'Category'
      }))
    } catch {
      return DEFAULT_CATEGORIES
    }
  },

  // Get category by ID
  getCategoryById: async (id) => {
    try {
      const response = await api.get(`/categories/${id}`)
      return response.data
    } catch (error) {
      console.error('Error fetching category:', error)
      throw error
    }
  },

  // Get products by category
  getProductsByCategory: async (categoryId, params = {}) => {
    try {
      const response = await api.get(`/categories/${categoryId}/products`, { params })
      return response.data
    } catch (error) {
      console.error('Error fetching category products:', error)
      throw error
    }
  }
}

export default categoryService
