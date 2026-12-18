import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import Loader from '../components/Loader'
import auctionService from '../services/auctionService'
import productService, { getProductImageUrl } from '../services/productService'
import authService from '../services/authService'

function Auctions() {
  const navigate = useNavigate()
  const user = authService.getUser()
  const isAuthenticated = authService.isAuthenticated()
  const isSellerOrAdmin = user?.role === 'seller' || user?.role === 'admin'
  const userId = user?.userId || user?.UserID

  const [auctions, setAuctions] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [filter, setFilter] = useState('active')
  const [failedImages, setFailedImages] = useState({})

  // Bid modal state
  const [selectedAuction, setSelectedAuction] = useState(null)
  const [bids, setBids] = useState([])
  const [bidAmount, setBidAmount] = useState('')
  const [bidding, setBidding] = useState(false)

  // Create auction modal state
  const [showCreate, setShowCreate] = useState(false)
  const [myProducts, setMyProducts] = useState([])
  const [createForm, setCreateForm] = useState({
    productId: '',
    startingPrice: '',
    minimumBidIncrement: '50',
    endTime: ''
  })

  useEffect(() => {
    fetchAuctions()
  }, [filter])

  const fetchAuctions = async () => {
    try {
      setLoading(true)
      const response = await auctionService.getAllAuctions({ status: filter })
      setAuctions(response.auctions || [])
      setError('')
    } catch (err) {
      console.error('Error fetching auctions:', err)
      setError('Failed to load auctions. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const openAuctionModal = async (auction) => {
    setError('')
    setNotice('')
    try {
      const res = await auctionService.getAuctionById(auction.AuctionID)
      const full = res.auction || auction
      setSelectedAuction(full)
      setBids(res.bids || [])
      setBidAmount(String(full.NextMinimumBid || full.StartingPrice || ''))
    } catch {
      setSelectedAuction(auction)
      setBids([])
      setBidAmount(String(auction.NextMinimumBid || auction.StartingPrice || ''))
    }
  }

  const handlePlaceBid = async (e) => {
    e.preventDefault()
    if (!isAuthenticated) {
      navigate('/login')
      return
    }
    if (!selectedAuction) return

    try {
      setBidding(true)
      setError('')
      await auctionService.placeBid(selectedAuction.AuctionID, { bidAmount: Number(bidAmount) })
      setNotice(`✅ Bid of ${bidAmount} ETB placed!`)
      await openAuctionModal(selectedAuction)
      await fetchAuctions()
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to place bid.')
    } finally {
      setBidding(false)
    }
  }

  const openCreateModal = async () => {
    setShowCreate(true)
    try {
      const res = user?.role === 'admin'
        ? await productService.getAllProducts()
        : await productService.getSellerProducts(userId)
      setMyProducts(res.products || [])
    } catch {
      setMyProducts([])
    }
  }

  const handleCreateAuction = async (e) => {
    e.preventDefault()
    try {
      setError('')
      await auctionService.createAuction({
        productId: Number(createForm.productId),
        startingPrice: Number(createForm.startingPrice),
        minimumBidIncrement: Number(createForm.minimumBidIncrement || 50),
        startTime: new Date().toISOString(),
        endTime: new Date(createForm.endTime).toISOString()
      })
      setShowCreate(false)
      setCreateForm({ productId: '', startingPrice: '', minimumBidIncrement: '50', endTime: '' })
      setNotice('✅ Auction created!')
      setFilter('active')
      await fetchAuctions()
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create auction.')
    }
  }

  const getTimeRemaining = (endTime) => {
    const diff = new Date(endTime) - new Date()
    if (diff <= 0) return 'Ended'
    const hours = Math.floor(diff / (1000 * 60 * 60))
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))
    if (hours > 24) return `${Math.floor(hours / 24)} days left`
    return `${hours}h ${minutes}m left`
  }

  if (loading) return <Loader />

  return (
    <div className="products-page">
      <div className="container">
        <div className="products-header" style={{ flexWrap: 'wrap', gap: '1rem' }}>
          <h1>Live Auctions 🔨</h1>
          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
            <button className={filter === 'active' ? '' : 'outline'} onClick={() => setFilter('active')}>Active</button>
            <button className={filter === 'upcoming' ? '' : 'outline'} onClick={() => setFilter('upcoming')}>Upcoming</button>
            <button className={filter === 'closed' ? '' : 'outline'} onClick={() => setFilter('closed')}>Closed</button>
            {isSellerOrAdmin && (
              <button onClick={openCreateModal}>+ Create Auction</button>
            )}
          </div>
        </div>

        {notice && <div className="alert success" style={{ marginBottom: '1.5rem' }}>{notice}</div>}
        {error && <div className="alert error" style={{ marginBottom: '1.5rem' }}>{error}</div>}

        {auctions.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
            <h3>No {filter} auctions found</h3>
            <p>Check back soon for exciting auction opportunities!</p>
          </div>
        ) : (
          <div className="products-grid">
            {auctions.map((auction) => {
              const imgUrl = getProductImageUrl(auction.ImageURL)
              const showImg = Boolean(imgUrl && !failedImages[auction.AuctionID])

              return (
                <div key={auction.AuctionID} className="product-card">
                  <div style={{ position: 'relative' }}>
                    <div className="product-image" style={{ backgroundColor: '#e5e7eb', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
                      {showImg ? (
                        <img
                          src={imgUrl}
                          alt={auction.ProductName}
                          onError={() => setFailedImages((p) => ({ ...p, [auction.AuctionID]: true }))}
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                      ) : (
                        <span style={{ fontSize: '3rem' }}>🔨</span>
                      )}
                    </div>
                    <span className="badge danger" style={{ position: 'absolute', top: '10px', right: '10px' }}>
                      {getTimeRemaining(auction.EndTime)}
                    </span>
                  </div>
                  <div className="product-info">
                    <h3 className="product-title">{auction.ProductName}</h3>
                    <div style={{ marginBottom: '0.75rem', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                      Starting: <strong>{auction.StartingPrice} ETB</strong>
                    </div>
                    <div className="product-price" style={{ marginBottom: '0.75rem' }}>
                      {auction.CurrentBid || auction.StartingPrice} ETB
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                      <span>👥 {auction.TotalBids || 0} bids</span>
                      {auction.WinnerName && <span>• 🏆 {auction.WinnerName}</span>}
                    </div>
                    <button style={{ width: '100%' }} onClick={() => openAuctionModal(auction)}>
                      {filter === 'active' ? '🔨 Place Bid & Details' : 'View Auction Result'}
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Bid & History Modal */}
      {selectedAuction && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '1rem' }}>
          <div className="card" style={{ width: '100%', maxWidth: '580px', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h2 style={{ marginBottom: 0 }}>{selectedAuction.ProductName}</h2>
              <button className="outline" onClick={() => setSelectedAuction(null)}>✕</button>
            </div>
            <p>{selectedAuction.Description}</p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem', padding: '1rem', backgroundColor: 'var(--gray-50)', borderRadius: 'var(--radius-md)' }}>
              <div><strong>Current Bid:</strong> {selectedAuction.CurrentBid || selectedAuction.StartingPrice} ETB</div>
              <div><strong>Min Next Bid:</strong> {selectedAuction.NextMinimumBid || selectedAuction.StartingPrice} ETB</div>
              <div><strong>Status:</strong> {selectedAuction.AuctionStatus}</div>
              <div><strong>Ends:</strong> {new Date(selectedAuction.EndTime).toLocaleString()}</div>
            </div>

            {selectedAuction.AuctionStatus === 'Active' && (
              <form onSubmit={handlePlaceBid} style={{ display: 'flex', gap: '0.75rem', marginBottom: '1.5rem' }}>
                <input
                  type="number"
                  step="0.01"
                  min={selectedAuction.NextMinimumBid || selectedAuction.StartingPrice}
                  value={bidAmount}
                  onChange={(e) => setBidAmount(e.target.value)}
                  required
                  style={{ flex: 1, padding: '0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--gray-300)' }}
                />
                <button type="submit" disabled={bidding}>
                  {bidding ? 'Placing...' : '🔨 Submit Bid'}
                </button>
              </form>
            )}

            {selectedAuction.WinnerName && selectedAuction.AuctionStatus === 'Closed' && (
              <div className="alert success" style={{ marginBottom: '1rem' }}>
                🏆 Winner: <strong>{selectedAuction.WinnerName}</strong> ({selectedAuction.WinningBid || selectedAuction.CurrentBid} ETB)
              </div>
            )}

            <h4>Bid History ({bids.length})</h4>
            {bids.length === 0 ? (
              <p>No bids placed yet.</p>
            ) : (
              <div style={{ maxHeight: '220px', overflowY: 'auto' }}>
                {bids.map((b) => (
                  <div key={b.BidID} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid var(--gray-100)' }}>
                    <span>{b.BidderName}</span>
                    <strong>{b.BidAmount} ETB</strong>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Create Auction Modal */}
      {showCreate && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '1rem' }}>
          <div className="card" style={{ width: '100%', maxWidth: '500px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ marginBottom: 0 }}>Create Product Auction</h3>
              <button className="outline" onClick={() => setShowCreate(false)}>✕</button>
            </div>
            <form onSubmit={handleCreateAuction} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div className="form-group">
                <label>Product *</label>
                <select value={createForm.productId} onChange={(e) => setCreateForm({ ...createForm, productId: e.target.value })} required>
                  <option value="">Select your product</option>
                  {myProducts.map((p) => (
                    <option key={p.ProductID} value={p.ProductID}>{p.ProductName} ({p.Price} ETB)</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>Starting Bid Price (ETB) *</label>
                <input type="number" min="1" step="0.01" value={createForm.startingPrice} onChange={(e) => setCreateForm({ ...createForm, startingPrice: e.target.value })} required />
              </div>
              <div className="form-group">
                <label>Minimum Bid Increment (ETB) *</label>
                <input type="number" min="1" step="1" value={createForm.minimumBidIncrement} onChange={(e) => setCreateForm({ ...createForm, minimumBidIncrement: e.target.value })} required />
              </div>
              <div className="form-group">
                <label>Auction End Date & Time *</label>
                <input type="datetime-local" value={createForm.endTime} onChange={(e) => setCreateForm({ ...createForm, endTime: e.target.value })} required />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
                <button type="button" className="outline" onClick={() => setShowCreate(false)}>Cancel</button>
                <button type="submit">Start Auction</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default Auctions
