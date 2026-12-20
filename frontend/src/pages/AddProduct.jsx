import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import productService from '../services/productService'
import categoryService from '../services/categoryService'

function AddProduct() {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [imagePreview, setImagePreview] = useState(null)
  const [bulkLoading, setBulkLoading] = useState(false)
  
  const [formData, setFormData] = useState({
    ProductName: '',
    ProductNameOromoo: '',
    Description: '',
    DescriptionOromoo: '',
    Price: '',
    StockQuantity: '',
    CategoryID: '',
    Condition: 'New',
    DiscountPercentage: '0',
    LowStockThreshold: '5',
    ImageFile: null
  })

  const [categories, setCategories] = useState([])

  useEffect(() => {
    categoryService.getCategoryOptions().then(setCategories)
  }, [])

  const handleInputChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
  }

  const handleImageChange = (e) => {
    const file = e.target.files[0]
    if (file) {
      // Check file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        setError('Image size must be less than 5MB')
        return
      }

      // Check file type
      if (!file.type.startsWith('image/')) {
        setError('Please select an image file')
        return
      }

      setFormData(prev => ({
        ...prev,
        ImageFile: file
      }))

      // Create preview
      const reader = new FileReader()
      reader.onloadend = () => {
        setImagePreview(reader.result)
      }
      reader.readAsDataURL(file)
      setError('')
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    setSuccess('')

    try {
      // Validate required fields
      if (!formData.ProductName.trim() || !formData.Price || formData.StockQuantity === '' || !formData.CategoryID) {
        setError('Please fill in all required fields')
        setLoading(false)
        return
      }

      if (Number(formData.Price) <= 0) {
        setError('Price must be greater than 0')
        setLoading(false)
        return
      }

      if (parseInt(formData.StockQuantity, 10) < 0) {
        setError('Stock quantity cannot be negative')
        setLoading(false)
        return
      }

      const token = localStorage.getItem('token')
      if (!token) {
        setError('Please login as a seller to add products')
        setLoading(false)
        return
      }

      // Create form data for multipart/form-data
      const data = new FormData()
      data.append('ProductName', formData.ProductName.trim())
      data.append('ProductNameOromoo', (formData.ProductNameOromoo || formData.ProductName).trim())
      data.append('Description', formData.Description)
      data.append('DescriptionOromoo', formData.DescriptionOromoo || formData.Description)
      data.append('Price', formData.Price)
      data.append('StockQuantity', formData.StockQuantity)
      data.append('CategoryID', formData.CategoryID)
      data.append('Condition', formData.Condition)
      data.append('DiscountPercentage', formData.DiscountPercentage)
      data.append('LowStockThreshold', formData.LowStockThreshold)

      if (formData.ImageFile) {
        data.append('image', formData.ImageFile)
      }

      await productService.createProduct(data)

      setSuccess('✅ Product added successfully!')

      setTimeout(() => {
        navigate('/dashboard')
      }, 1500)

    } catch (err) {
      console.error('Error adding product:', err)
      setError(err.response?.data?.error || err.response?.data?.message || 'Failed to add product. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleBulkUpload = async (event) => {
    const file = event.target.files[0]
    if (!file) return

    try {
      setBulkLoading(true)
      setError('')
      const text = await file.text()
      const lines = text.split(/\r?\n/).filter((line) => line.trim())
      if (lines.length < 2) throw new Error('CSV must contain a header and at least one product')

      const headers = lines[0].split(',').map((value) => value.trim())
      let created = 0
      for (const line of lines.slice(1)) {
        const values = line.match(/("([^"]|"")*"|[^,]+)/g)?.map((value) => value.replace(/^"|"$/g, '').replace(/""/g, '"')) || []
        const row = Object.fromEntries(headers.map((header, index) => [header, values[index] || '']))
        if (!row.name || !row.price || !row.category_id) continue

        const data = new FormData()
        data.append('ProductName', row.name)
        data.append('ProductNameOromoo', row.name_oromoo || row.name)
        data.append('Description', row.description || '')
        data.append('DescriptionOromoo', row.description_oromoo || row.description || '')
        data.append('Price', row.price)
        data.append('StockQuantity', row.stock || '0')
        data.append('CategoryID', row.category_id)
        data.append('Condition', row.condition || 'New')
        data.append('DiscountPercentage', row.discount || '0')
        data.append('LowStockThreshold', row.low_stock_threshold || '5')
        await productService.createProduct(data)
        created += 1
      }
      setSuccess(`✅ Bulk upload created ${created} product${created === 1 ? '' : 's'}`)
      if (created > 0) setTimeout(() => navigate('/dashboard'), 1200)
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Bulk upload failed')
    } finally {
      setBulkLoading(false)
      event.target.value = ''
    }
  }

  const handleCancel = () => {
    navigate('/products')
  }

  return (
    <div className="add-product-page" style={{ 
      padding: '2rem 0', 
      minHeight: '100vh', 
      backgroundColor: '#f9fafb' 
    }}>
      <div className="container" style={{ maxWidth: '900px', margin: '0 auto' }}>
        {/* Header */}
        <div style={{
          textAlign: 'center',
          marginBottom: '3rem',
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          padding: '3rem 2rem',
          borderRadius: 'var(--radius-xl)',
          color: 'white',
          boxShadow: '0 20px 60px rgba(102, 126, 234, 0.3)'
        }}>
          <h1 style={{
            fontSize: '3rem',
            marginBottom: '0.75rem',
            textShadow: '2px 2px 4px rgba(0,0,0,0.3)'
          }}>
            📦 Add New Product
          </h1>
          <p style={{ fontSize: '1.2rem', opacity: 0.95 }}>
            List your product and start selling to thousands of customers
          </p>
        </div>

        <div className="card" style={{ marginBottom: '2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
          <div>
            <strong>Bulk CSV Upload</strong>
            <div style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '0.25rem' }}>
              Headers: name, name_oromoo, description, price, stock, category_id, condition, discount
            </div>
          </div>
          <label className="outline" style={{ padding: '0.75rem 1rem', borderRadius: 'var(--radius-md)', cursor: bulkLoading ? 'wait' : 'pointer' }}>
            {bulkLoading ? 'Uploading...' : '📄 Choose CSV'}
            <input type="file" accept=".csv,text/csv" onChange={handleBulkUpload} disabled={bulkLoading} style={{ display: 'none' }} />
          </label>
        </div>

        {/* Success Message */}
        {success && (
          <div style={{
            backgroundColor: '#10b981',
            color: 'white',
            padding: '1.25rem 2rem',
            borderRadius: 'var(--radius-lg)',
            marginBottom: '2rem',
            fontSize: '1.1rem',
            fontWeight: '600',
            textAlign: 'center',
            animation: 'slideInDown 0.5s ease-out'
          }}>
            {success}
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div style={{
            backgroundColor: '#ef4444',
            color: 'white',
            padding: '1.25rem 2rem',
            borderRadius: 'var(--radius-lg)',
            marginBottom: '2rem',
            fontSize: '1.1rem',
            fontWeight: '600',
            textAlign: 'center'
          }}>
            ❌ {error}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit}>
          <div style={{
            backgroundColor: 'white',
            padding: '3rem',
            borderRadius: 'var(--radius-xl)',
            boxShadow: 'var(--shadow-lg)',
            border: '2px solid var(--gray-100)'
          }}>
            {/* Image Upload Section */}
            <div style={{ marginBottom: '2.5rem' }}>
              <h3 style={{ 
                fontSize: '1.5rem', 
                marginBottom: '1.5rem',
                color: 'var(--text-primary)',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem'
              }}>
                📸 Product Image
              </h3>

              <div style={{
                display: 'flex',
                gap: '2rem',
                flexWrap: 'wrap',
                alignItems: 'flex-start'
              }}>
                {/* Image Preview */}
                <div style={{
                  width: '300px',
                  height: '300px',
                  backgroundColor: 'var(--gray-100)',
                  borderRadius: 'var(--radius-lg)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  overflow: 'hidden',
                  border: '3px dashed var(--gray-300)',
                  position: 'relative'
                }}>
                  {imagePreview ? (
                    <img 
                      src={imagePreview} 
                      alt="Preview" 
                      style={{ 
                        width: '100%', 
                        height: '100%', 
                        objectFit: 'cover' 
                      }} 
                    />
                  ) : (
                    <div style={{ textAlign: 'center', color: 'var(--text-secondary)' }}>
                      <div style={{ fontSize: '5rem', marginBottom: '1rem' }}>📷</div>
                      <p style={{ fontSize: '1.1rem' }}>No image selected</p>
                    </div>
                  )}
                </div>

                {/* Upload Button */}
                <div style={{ flex: 1, minWidth: '250px' }}>
                  <label style={{
                    display: 'block',
                    marginBottom: '1rem',
                    fontWeight: '600',
                    fontSize: '1rem',
                    color: 'var(--text-primary)'
                  }}>
                    Upload Product Image
                  </label>
                  
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageChange}
                    style={{ display: 'none' }}
                    id="image-upload"
                  />
                  
                  <label
                    htmlFor="image-upload"
                    style={{
                      display: 'inline-block',
                      padding: '1rem 2rem',
                      backgroundColor: 'var(--primary)',
                      color: 'white',
                      borderRadius: 'var(--radius-md)',
                      cursor: 'pointer',
                      fontSize: '1.1rem',
                      fontWeight: '600',
                      transition: 'all 0.3s ease',
                      marginBottom: '1rem'
                    }}
                    className="upload-button"
                  >
                    📁 Choose Image
                  </label>

                  <div style={{
                    backgroundColor: 'var(--gray-100)',
                    padding: '1.5rem',
                    borderRadius: 'var(--radius-md)',
                    fontSize: '0.95rem',
                    color: 'var(--text-secondary)',
                    lineHeight: '1.7'
                  }}>
                    <p><strong>Tips:</strong></p>
                    <ul style={{ marginLeft: '1.5rem', marginTop: '0.5rem' }}>
                      <li>Use high-quality images (JPG, PNG, WEBP)</li>
                      <li>Maximum file size: 5MB</li>
                      <li>Recommended size: 800x800 pixels</li>
                      <li>Show product from multiple angles</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>

            <hr style={{ border: 'none', borderTop: '2px solid var(--gray-100)', margin: '2.5rem 0' }} />

            {/* Product Information */}
            <h3 style={{ 
              fontSize: '1.5rem', 
              marginBottom: '1.5rem',
              color: 'var(--text-primary)',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem'
            }}>
              ℹ️ Product Information
            </h3>

            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
              gap: '1.5rem',
              marginBottom: '2rem'
            }}>
              {/* Product Name (English) */}
              <div>
                <label style={{
                  display: 'block',
                  marginBottom: '0.6rem',
                  fontWeight: '600',
                  fontSize: '1rem',
                  color: 'var(--text-primary)'
                }}>
                  Product Name (English) <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <input
                  type="text"
                  name="ProductName"
                  value={formData.ProductName}
                  onChange={handleInputChange}
                  placeholder="e.g., Smartphone X Pro"
                  required
                  style={{
                    width: '100%',
                    padding: '0.875rem 1rem',
                    fontSize: '1rem',
                    borderRadius: 'var(--radius-md)',
                    border: '2px solid var(--gray-300)',
                    transition: 'all 0.3s ease'
                  }}
                />
              </div>

              {/* Product Name (Oromoo) */}
              <div>
                <label style={{
                  display: 'block',
                  marginBottom: '0.6rem',
                  fontWeight: '600',
                  fontSize: '1rem',
                  color: 'var(--text-primary)'
                }}>
                  Product Name (Afaan Oromoo)
                </label>
                <input
                  type="text"
                  name="ProductNameOromoo"
                  value={formData.ProductNameOromoo}
                  onChange={handleInputChange}
                  placeholder="e.g., Bilbila X Pro"
                  style={{
                    width: '100%',
                    padding: '0.875rem 1rem',
                    fontSize: '1rem',
                    borderRadius: 'var(--radius-md)',
                    border: '2px solid var(--gray-300)',
                    transition: 'all 0.3s ease'
                  }}
                />
              </div>
            </div>

            {/* Description (English) */}
            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{
                display: 'block',
                marginBottom: '0.6rem',
                fontWeight: '600',
                fontSize: '1rem',
                color: 'var(--text-primary)'
              }}>
                Description (English)
              </label>
              <textarea
                name="Description"
                value={formData.Description}
                onChange={handleInputChange}
                placeholder="Describe your product features, specifications, and benefits..."
                rows="4"
                style={{
                  width: '100%',
                  padding: '0.875rem 1rem',
                  fontSize: '1rem',
                  borderRadius: 'var(--radius-md)',
                  border: '2px solid var(--gray-300)',
                  transition: 'all 0.3s ease',
                  resize: 'vertical',
                  fontFamily: 'inherit'
                }}
              />
            </div>

            {/* Description (Oromoo) */}
            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{
                display: 'block',
                marginBottom: '0.6rem',
                fontWeight: '600',
                fontSize: '1rem',
                color: 'var(--text-primary)'
              }}>
                Description (Afaan Oromoo)
              </label>
              <textarea
                name="DescriptionOromoo"
                value={formData.DescriptionOromoo}
                onChange={handleInputChange}
                placeholder="Ibsa oomishaa..."
                rows="4"
                style={{
                  width: '100%',
                  padding: '0.875rem 1rem',
                  fontSize: '1rem',
                  borderRadius: 'var(--radius-md)',
                  border: '2px solid var(--gray-300)',
                  transition: 'all 0.3s ease',
                  resize: 'vertical',
                  fontFamily: 'inherit'
                }}
              />
            </div>

            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: '1.5rem',
              marginBottom: '2rem'
            }}>
              {/* Price */}
              <div>
                <label style={{
                  display: 'block',
                  marginBottom: '0.6rem',
                  fontWeight: '600',
                  fontSize: '1rem',
                  color: 'var(--text-primary)'
                }}>
                  Price (ETB) <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <input
                  type="number"
                  name="Price"
                  value={formData.Price}
                  onChange={handleInputChange}
                  placeholder="e.g., 12500"
                  min="0"
                  step="0.01"
                  required
                  style={{
                    width: '100%',
                    padding: '0.875rem 1rem',
                    fontSize: '1rem',
                    borderRadius: 'var(--radius-md)',
                    border: '2px solid var(--gray-300)',
                    transition: 'all 0.3s ease'
                  }}
                />
              </div>

              {/* Stock Quantity */}
              <div>
                <label style={{
                  display: 'block',
                  marginBottom: '0.6rem',
                  fontWeight: '600',
                  fontSize: '1rem',
                  color: 'var(--text-primary)'
                }}>
                  Stock Quantity <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <input
                  type="number"
                  name="StockQuantity"
                  value={formData.StockQuantity}
                  onChange={handleInputChange}
                  placeholder="e.g., 50"
                  min="0"
                  required
                  style={{
                    width: '100%',
                    padding: '0.875rem 1rem',
                    fontSize: '1rem',
                    borderRadius: 'var(--radius-md)',
                    border: '2px solid var(--gray-300)',
                    transition: 'all 0.3s ease'
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '0.6rem', fontWeight: '600' }}>
                  Discount Percentage
                </label>
                <input
                  type="number"
                  name="DiscountPercentage"
                  value={formData.DiscountPercentage}
                  onChange={handleInputChange}
                  min="0"
                  max="100"
                  step="0.01"
                  style={{ width: '100%', padding: '0.875rem 1rem', borderRadius: 'var(--radius-md)', border: '2px solid var(--gray-300)' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '0.6rem', fontWeight: '600' }}>
                  Low Stock Alert Threshold
                </label>
                <input
                  type="number"
                  name="LowStockThreshold"
                  value={formData.LowStockThreshold}
                  onChange={handleInputChange}
                  min="0"
                  style={{ width: '100%', padding: '0.875rem 1rem', borderRadius: 'var(--radius-md)', border: '2px solid var(--gray-300)' }}
                />
              </div>

              {/* Category */}
              <div>
                <label style={{
                  display: 'block',
                  marginBottom: '0.6rem',
                  fontWeight: '600',
                  fontSize: '1rem',
                  color: 'var(--text-primary)'
                }}>
                  Category <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <select
                  name="CategoryID"
                  value={formData.CategoryID}
                  onChange={handleInputChange}
                  required
                  style={{
                    width: '100%',
                    padding: '0.875rem 1rem',
                    fontSize: '1rem',
                    borderRadius: 'var(--radius-md)',
                    border: '2px solid var(--gray-300)',
                    transition: 'all 0.3s ease',
                    backgroundColor: 'white'
                  }}
                >
                  <option value="">Select a category</option>
                  {categories.map(cat => (
                    <option key={cat.id} value={cat.id}>{cat.name}</option>
                  ))}
                </select>
              </div>

              {/* Condition */}
              <div>
                <label style={{
                  display: 'block',
                  marginBottom: '0.6rem',
                  fontWeight: '600',
                  fontSize: '1rem',
                  color: 'var(--text-primary)'
                }}>
                  Condition <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <select
                  name="Condition"
                  value={formData.Condition}
                  onChange={handleInputChange}
                  required
                  style={{
                    width: '100%',
                    padding: '0.875rem 1rem',
                    fontSize: '1rem',
                    borderRadius: 'var(--radius-md)',
                    border: '2px solid var(--gray-300)',
                    transition: 'all 0.3s ease',
                    backgroundColor: 'white'
                  }}
                >
                  <option value="New">New</option>
                  <option value="Like New">Like New</option>
                  <option value="Used - Excellent">Used - Excellent</option>
                  <option value="Used - Good">Used - Good</option>
                  <option value="Used - Fair">Used - Fair</option>
                </select>
              </div>
            </div>

            {/* Action Buttons */}
            <div style={{
              display: 'flex',
              gap: '1.5rem',
              justifyContent: 'flex-end',
              marginTop: '3rem',
              paddingTop: '2rem',
              borderTop: '2px solid var(--gray-100)'
            }}>
              <button
                type="button"
                onClick={handleCancel}
                className="outline"
                style={{
                  padding: '1.1rem 2.5rem',
                  fontSize: '1.1rem',
                  fontWeight: '600'
                }}
              >
                ❌ Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                style={{
                  padding: '1.1rem 2.5rem',
                  fontSize: '1.1rem',
                  fontWeight: '700',
                  backgroundColor: loading ? 'var(--gray-400)' : 'var(--primary)',
                  cursor: loading ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem'
                }}
              >
                {loading ? (
                  <>
                    <span className="spinner"></span>
                    Adding Product...
                  </>
                ) : (
                  <>✅ Add Product</>
                )}
              </button>
            </div>
          </div>
        </form>

        {/* Info Box */}
        <div style={{
          marginTop: '3rem',
          padding: '2rem',
          background: 'linear-gradient(135deg, #f3f4f6 0%, #e5e7eb 100%)',
          borderRadius: 'var(--radius-lg)',
          border: '1px solid var(--gray-200)'
        }}>
          <h4 style={{ marginBottom: '1rem', fontSize: '1.3rem' }}>💡 Selling Tips</h4>
          <ul style={{ 
            marginLeft: '1.5rem', 
            lineHeight: '2',
            color: 'var(--text-secondary)',
            fontSize: '1.05rem'
          }}>
            <li>Use clear, well-lit photos of your product</li>
            <li>Write detailed descriptions with all specifications</li>
            <li>Set competitive prices by checking similar products</li>
            <li>Keep your stock quantity up to date</li>
            <li>Respond quickly to customer inquiries</li>
            <li>Offer excellent customer service for better ratings</li>
          </ul>
        </div>
      </div>

      <style>{`
        @keyframes slideInDown {
          from { opacity: 0; transform: translateY(-30px); }
          to { opacity: 1; transform: translateY(0); }
        }

        input:focus, textarea:focus, select:focus {
          outline: none;
          border-color: var(--primary);
          box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.1);
        }

        .upload-button:hover {
          transform: translateY(-2px);
          box-shadow: 0 8px 20px rgba(37, 99, 235, 0.3);
        }

        .spinner {
          display: inline-block;
          width: 16px;
          height: 16px;
          border: 2px solid rgba(255,255,255,0.3);
          border-top-color: white;
          border-radius: 50%;
          animation: spin 0.6s linear infinite;
        }

        @keyframes spin {
          to { transform: rotate(360deg); }
        }

        button {
          transition: all 0.3s ease;
        }

        button:hover:not(:disabled) {
          transform: translateY(-2px);
          box-shadow: 0 8px 20px rgba(0,0,0,0.15);
        }

        button:active:not(:disabled) {
          transform: translateY(0);
        }
      `}</style>
    </div>
  )
}

export default AddProduct
