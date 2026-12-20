import api from './api'

const BACKEND_ORIGIN = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/api\/?$/, '')

export function getProductImageUrl(imageUrl) {
  if (!imageUrl || typeof imageUrl !== 'string') return null
  const trimmed = imageUrl.trim()
  if (!trimmed) return null
  if (/^(https?:|data:|blob:)/i.test(trimmed)) return trimmed
  if (trimmed.startsWith('/')) return `${BACKEND_ORIGIN}${trimmed}`
  return `${BACKEND_ORIGIN}/${trimmed}`
}

export function getLocalizedProductField(product, field, language = 'en') {
  if (!product) return ''
  if (language === 'om') {
    const omValue = product[`${field}Oromoo`]
    if (omValue) return omValue
  }
  if (language === 'am') {
    const amValue = product[`${field}Amharic`]
    if (amValue) return amValue
  }
  return product[field] || ''
}

const cleanParams = (params = {}) => {
  const cleaned = {}
  Object.entries(params).forEach(([key, value]) => {
    if (value !== '' && value !== null && value !== undefined) {
      cleaned[key] = value
    }
  })
  return cleaned
}

const productService = {
  async getAllProducts(params = {}) {
    const sortMap = {
      'price-low': 'price_asc',
      'price-high': 'price_desc',
      popular: 'newest',
      rating: 'newest',
    }
    const apiParams = {
      q: params.search,
      category_id: params.category,
      condition: params.condition,
      sort: sortMap[params.sortBy] || params.sortBy,
      min_price: params.minPrice,
      max_price: params.maxPrice,
      in_stock: params.inStock ? 'true' : undefined,
      sale_only: params.saleOnly ? 'true' : undefined,
    }
    const response = await api.get('/products', { params: cleanParams(apiParams) })
    return response.data
  },

  async getProductById(id) {
    const response = await api.get(`/products/${id}`)
    return response.data
  },

  async createProduct(productData) {
    const config =
      productData instanceof FormData
        ? { headers: { 'Content-Type': 'multipart/form-data' } }
        : undefined
    const response = await api.post('/products', productData, config)
    return response.data
  },

  async updateProduct(id, productData) {
    const config =
      productData instanceof FormData
        ? { headers: { 'Content-Type': 'multipart/form-data' } }
        : undefined
    const response = await api.put(`/products/${id}`, productData, config)
    return response.data
  },

  async deleteProduct(id) {
    const response = await api.delete(`/products/${id}`)
    return response.data
  },

  async searchProducts(query) {
    const response = await api.get('/products/search', { params: { q: query } })
    return response.data
  },

  async getProductsByCategory(categoryId) {
    const response = await api.get(`/products/category/${categoryId}`)
    return response.data
  },

  async getSellerProducts() {
    const response = await api.get('/products/mine')
    return response.data
  }
}

export default productService
