import { useState, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { useLanguage } from '../contexts/LanguageContext'
import productService, { getProductImageUrl, getLocalizedProductField } from '../services/productService'
import cartService from '../services/cartService'
import reviewService from '../services/reviewService'
import adminService from '../services/adminService'
import Loader from '../components/Loader'

function ProductDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { language } = useLanguage()
  const [product, setProduct] = useState(null)
  const [reviews, setReviews] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [cartError, setCartError] = useState('')
  const [notice, setNotice] = useState('')
  const [quantity, setQuantity] = useState(1)
  const [addingToCart, setAddingToCart] = useState(false)
  const [imgError, setImgError] = useState(false)

  const [reviewForm, setReviewForm] = useState({ productRating: 5, reviewTitle: '', reviewText: '' })
  const [submittingReview, setSubmittingReview] = useState(false)
  const [showReport, setShowReport] = useState(false)
  const [reportReason, setReportReason] = useState('')

  useEffect(() => {
    fetchProduct()
  }, [id])

  const fetchProduct = async () => {
    try {
      setLoading(true)
      setImgError(false)
      setCartError('')
      const [prodRes, revRes] = await Promise.all([
        productService.getProductById(id),
        reviewService.getProductReviews(id).catch(() => ({ reviews: [] }))
      ])
      setProduct(prodRes.product)
      setReviews(revRes.reviews || [])
      setError('')
    } catch (err) {
      console.error('Error fetching product:', err)
      setError(err.response?.data?.message || err.response?.data?.error || 'Failed to load product details.')
    } finally {
      setLoading(false)
    }
  }

  const addItemToCart = async () => {
    const token = localStorage.getItem('token')
    if (!token) {
      setCartError('Please login first to add items to your cart.')
      setTimeout(() => navigate(`/login?redirect=${encodeURIComponent(`/products/${id}`)}`), 1000)
      return false
    }

    try {
      setAddingToCart(true)
      setCartError('')
      await cartService.addToCart({
        productId: product.ProductID,
        quantity
      })
      return true
    } catch (err) {
      console.error('Error adding to cart:', err)
      setCartError(
        err.response?.data?.message ||
        err.response?.data?.error ||
        'Failed to add to cart. Please try again.'
      )
      return false
    } finally {
      setAddingToCart(false)
    }
  }

  const handleAddToCart = async () => {
    const ok = await addItemToCart()
    if (ok) {
      navigate('/cart')
    }
  }

  const handleBuyNow = async () => {
    const ok = await addItemToCart()
    if (ok) {
      navigate('/checkout')
    }
  }

  const handleReviewSubmit = async (e) => {
    e.preventDefault()
    if (!localStorage.getItem('token')) {
      navigate('/login')
      return
    }
    try {
      setSubmittingReview(true)
      setCartError('')
      await reviewService.createReview({
        productId: product.ProductID,
        productRating: Number(reviewForm.productRating),
        reviewTitle: reviewForm.reviewTitle,
        reviewText: reviewForm.reviewText
      })
      setNotice('✅ Review submitted!')
      setReviewForm({ productRating: 5, reviewTitle: '', reviewText: '' })
      await fetchProduct()
    } catch (err) {
      setCartError(err.response?.data?.error || 'Could not submit review.')
    } finally {
      setSubmittingReview(false)
    }
  }

  const handleReportSubmit = async (e) => {
    e.preventDefault()
    if (!localStorage.getItem('token')) {
      navigate('/login')
      return
    }
    try {
      setCartError('')
      await adminService.submitReport({
        reportType: 'Product',
        productId: product.ProductID,
        reportedUserId: product.SellerID,
        reportReason
      })
      setShowReport(false)
      setReportReason('')
      setNotice('✅ Report submitted to platform moderators.')
    } catch (err) {
      setCartError(err.response?.data?.error || 'Failed to submit report.')
    }
  }

  if (loading) {
    return <Loader />
  }

  if (error || !product) {
    return (
      <div className="container" style={{ padding: '3rem 0', textAlign: 'center' }}>
        <div className="card">
          <h2>Product Not Found</h2>
          <p>{error}</p>
          <Link to="/products">
            <button style={{ marginTop: '1rem' }}>Back to Products</button>
          </Link>
        </div>
      </div>
    )
  }

  const imageUrl = getProductImageUrl(product.ImageURL)
  const productName = getLocalizedProductField(product, 'ProductName', language)
  const description = getLocalizedProductField(product, 'Description', language)
  const isFallbackLanguage =
    language !== 'en' &&
    !product[`Description${language === 'om' ? 'Oromoo' : 'Amharic'}`] &&
    Boolean(product.Description)
  const categoryName =
    language === 'om' && product.CategoryNameOromoo
      ? product.CategoryNameOromoo
      : language === 'am' && product.CategoryNameAmharic
      ? product.CategoryNameAmharic
      : product.CategoryName || 'Uncategorized'
  const ratingValue = Number(product.Rating || 0).toFixed(1)

  return (
    <div className="container" style={{ padding: '2rem 0' }}>
      <div style={{ marginBottom: '1.5rem' }}>
        <Link to="/products" style={{ color: 'var(--primary)', display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
          ← Back to Products
        </Link>
      </div>

      {notice && (
        <div className="alert success" style={{ marginBottom: '1.5rem' }}>
          {notice}
        </div>
      )}

      {cartError && (
        <div className="alert error" style={{ marginBottom: '1.5rem' }}>
          {cartError}
        </div>
      )}

      <div className="grid" style={{ gridTemplateColumns: '1fr 1fr', gap: '3rem' }}>
        <div>
          <div style={{
            width: '100%',
            height: '500px',
            backgroundColor: 'var(--gray-200)',
            borderRadius: 'var(--radius-lg)',
            overflow: 'hidden',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '6rem'
          }}>
            {imageUrl && !imgError ? (
              <img
                src={imageUrl}
                alt={productName}
                onError={() => setImgError(true)}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            ) : (
              '📦'
            )}
          </div>
        </div>

        <div>
          <h1 style={{ fontSize: '2rem', marginBottom: '1rem' }}>{productName}</h1>

          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
              <span>⭐</span>
              <span style={{ fontWeight: '600' }}>{ratingValue}</span>
            </div>
            <span style={{ color: 'var(--text-secondary)' }}>•</span>
            <span style={{ color: 'var(--text-secondary)' }}>
              {product.ReviewCount || 0} reviews
            </span>
            <span style={{ color: 'var(--text-secondary)' }}>•</span>
            <span style={{ color: 'var(--text-secondary)' }}>
              {product.SoldCount || 0} sold
            </span>
          </div>

          <div style={{ fontSize: '2.5rem', fontWeight: '700', color: 'var(--primary)', marginBottom: '1.5rem' }}>
            {product.Price} ETB
          </div>

          <div style={{ marginBottom: '2rem' }}>
            <h3 style={{ fontSize: '1.1rem', marginBottom: '0.75rem' }}>
              Description
              {isFallbackLanguage && (
                <span style={{ marginLeft: '0.5rem', fontSize: '0.8rem', fontWeight: '500', color: 'var(--text-secondary)' }}>
                  (Original: {product.OriginalLanguage || 'en'})
                </span>
              )}
            </h3>
            <p style={{ color: 'var(--text-secondary)', lineHeight: '1.8' }}>
              {description || 'No description available.'}
            </p>
          </div>

          <div style={{ marginBottom: '2rem' }}>
            <div style={{ display: 'flex', gap: '2rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
              <div>
                <span style={{ color: 'var(--text-secondary)' }}>Category:</span>
                <span style={{ marginLeft: '0.5rem', fontWeight: '600' }}>
                  {categoryName}
                </span>
              </div>
              <div>
                <span style={{ color: 'var(--text-secondary)' }}>Condition:</span>
                <span style={{ marginLeft: '0.5rem', fontWeight: '600' }}>
                  {product.Condition || 'New'}
                </span>
              </div>
              {product.SellerName && (
                <div>
                  <span style={{ color: 'var(--text-secondary)' }}>Seller:</span>
                  <span style={{ marginLeft: '0.5rem', fontWeight: '600' }}>
                    {product.SellerName}
                  </span>
                </div>
              )}
            </div>
            <div>
              <span style={{ color: 'var(--text-secondary)' }}>Stock:</span>
              <span style={{ marginLeft: '0.5rem', fontWeight: '600', color: product.StockQuantity > 0 ? 'var(--success)' : 'var(--danger)' }}>
                {product.StockQuantity > 0 ? `${product.StockQuantity} available` : 'Out of stock'}
              </span>
            </div>
          </div>

          {product.StockQuantity > 0 && (
            <>
              <div style={{ marginBottom: '1.5rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600' }}>
                  Quantity:
                </label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  <button
                    className="outline"
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    style={{ padding: '0.5rem 1rem', fontSize: '1.2rem' }}
                  >
                    −
                  </button>
                  <span style={{ minWidth: '50px', textAlign: 'center', fontSize: '1.25rem', fontWeight: '600' }}>
                    {quantity}
                  </span>
                  <button
                    className="outline"
                    onClick={() => setQuantity(Math.min(product.StockQuantity, quantity + 1))}
                    style={{ padding: '0.5rem 1rem', fontSize: '1.2rem' }}
                  >
                    +
                  </button>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem' }}>
                <button
                  onClick={handleAddToCart}
                  disabled={addingToCart}
                  className="outline"
                  style={{ flex: 1, padding: '1rem', fontSize: '1.1rem' }}
                >
                  {addingToCart ? 'Adding...' : '🛒 Add to Cart'}
                </button>
                <button
                  onClick={handleBuyNow}
                  disabled={addingToCart}
                  style={{ flex: 1, padding: '1rem', fontSize: '1.1rem' }}
                >
                  Buy Now
                </button>
              </div>
            </>
          )}

          {product.StockQuantity === 0 && (
            <div className="alert warning" style={{ marginBottom: '1rem' }}>
              This product is currently out of stock. Check back later!
            </div>
          )}

          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
            {product.SellerID && (
              <Link to={`/messages?to=${product.SellerID}&product=${product.ProductID}`}>
                <button className="outline">💬 Message Seller</button>
              </Link>
            )}
            <button className="outline" onClick={() => setShowReport(!showReport)}>
              🚩 Report Listing
            </button>
          </div>

          {showReport && (
            <form onSubmit={handleReportSubmit} className="card" style={{ marginTop: '1rem', padding: '1rem' }}>
              <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '600' }}>Reason for report</label>
              <textarea
                rows="2"
                required
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                placeholder="Describe the issue with this listing..."
                style={{ width: '100%', marginBottom: '0.75rem' }}
              />
              <button type="submit">Submit Report</button>
            </form>
          )}
        </div>
      </div>

      {/* Reviews & Ratings Section */}
      <div style={{ marginTop: '3rem' }}>
        <div className="card">
          <h2 style={{ marginBottom: '1.5rem' }}>⭐ Customer Reviews ({reviews.length})</h2>

          {reviews.length === 0 ? (
            <p style={{ marginBottom: '1.5rem' }}>No reviews yet for this product.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '2rem' }}>
              {reviews.map((rev) => (
                <div key={rev.ReviewID} style={{ padding: '1rem', border: '1px solid var(--gray-200)', borderRadius: 'var(--radius-md)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                    <strong>{rev.ReviewerName} {rev.IsVerifiedPurchase ? '✅' : ''}</strong>
                    <span>{'⭐'.repeat(rev.ProductRating)}</span>
                  </div>
                  {rev.ReviewTitle && <div style={{ fontWeight: '600', marginBottom: '0.25rem' }}>{rev.ReviewTitle}</div>}
                  <p style={{ marginBottom: '0.25rem' }}>{rev.ReviewText}</p>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                    {new Date(rev.CreatedAt).toLocaleDateString()}
                  </div>
                </div>
              ))}
            </div>
          )}

          <form onSubmit={handleReviewSubmit} style={{ borderTop: '1px solid var(--gray-200)', paddingTop: '1.5rem' }}>
            <h3 style={{ marginBottom: '1rem' }}>Write a Review (Verified Delivered Purchases)</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '1rem', marginBottom: '1rem' }}>
              <div className="form-group">
                <label>Rating</label>
                <select
                  value={reviewForm.productRating}
                  onChange={(e) => setReviewForm({ ...reviewForm, productRating: e.target.value })}
                >
                  <option value="5">5 Stars — Excellent</option>
                  <option value="4">4 Stars — Good</option>
                  <option value="3">3 Stars — Average</option>
                  <option value="2">2 Stars — Fair</option>
                  <option value="1">1 Star — Poor</option>
                </select>
              </div>
              <div className="form-group">
                <label>Review Title</label>
                <input
                  type="text"
                  value={reviewForm.reviewTitle}
                  onChange={(e) => setReviewForm({ ...reviewForm, reviewTitle: e.target.value })}
                  placeholder="Summary of your experience"
                />
              </div>
            </div>
            <div className="form-group" style={{ marginBottom: '1rem' }}>
              <label>Review Details</label>
              <textarea
                rows="3"
                value={reviewForm.reviewText}
                onChange={(e) => setReviewForm({ ...reviewForm, reviewText: e.target.value })}
                placeholder="Share what you liked or disliked..."
              />
            </div>
            <button type="submit" disabled={submittingReview}>
              {submittingReview ? 'Submitting...' : 'Submit Review'}
            </button>
          </form>
        </div>
      </div>

      {/* Additional Info Section */}
      <div style={{ marginTop: '2rem' }}>
        <div className="card">
          <h2 style={{ marginBottom: '1.5rem' }}>Additional Information</h2>
          <div className="grid grid-cols-3" style={{ gap: '2rem' }}>
            <div>
              <h4>🚚 Shipping</h4>
              <p style={{ color: 'var(--text-secondary)' }}>
                Standard & Express delivery across Ethiopia
              </p>
            </div>
            <div>
              <h4>🔄 Returns</h4>
              <p style={{ color: 'var(--text-secondary)' }}>
                30-day return policy for unused items
              </p>
            </div>
            <div>
              <h4>🛡️ Warranty</h4>
              <p style={{ color: 'var(--text-secondary)' }}>
                Verified sellers and secure ETB payments
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default ProductDetail
