import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import Loader from '../components/Loader'
import cartService from '../services/cartService'
import { getProductImageUrl } from '../services/productService'
import liveShoppingService from '../services/liveShoppingService'

function getViewerId(sessionId) {
  const key = `live-shopping-viewer-${sessionId}`
  let viewerId = sessionStorage.getItem(key)

  if (!viewerId) {
    viewerId = window.crypto.randomUUID()
    sessionStorage.setItem(key, viewerId)
  }

  return viewerId
}

function LiveShoppingSession() {
  const { id } = useParams()
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [addingProductId, setAddingProductId] = useState(null)

  const loadSession = async () => {
    try {
      setLoading(true)
      const result = await liveShoppingService.getSession(id)
      setSession(result)
      setError('')
    } catch (err) {
      setError(err.response?.data?.error || 'Could not load this live session.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadSession()
  }, [id])

  useEffect(() => {
    let active = true
    const refreshSession = async () => {
      try {
        const result = await liveShoppingService.getSession(id)
        if (active) setSession(result)
      } catch (err) {
        if (active) setError(err.response?.data?.error || 'Could not refresh this live session.')
      }
    }

    const intervalId = window.setInterval(refreshSession, 15000)
    return () => {
      active = false
      window.clearInterval(intervalId)
    }
  }, [id])

  useEffect(() => {
    if (session?.SessionStatus !== 'Live') return undefined

    const viewerId = getViewerId(id)
    let active = true
    const heartbeat = async () => {
      try {
        const presence = await liveShoppingService.updateViewerPresence(id, 'join', viewerId)
        if (active) {
          setSession((current) => current
            ? { ...current, ViewerCount: presence.viewerCount, CurrentViewers: presence.viewerCount }
            : current)
        }
      } catch (err) {
        if (active) setError(err.response?.data?.error || 'Could not update the live viewer count.')
      }
    }

    heartbeat()
    const intervalId = window.setInterval(heartbeat, 15000)

    return () => {
      active = false
      window.clearInterval(intervalId)
      liveShoppingService.updateViewerPresence(id, 'leave', viewerId).catch((err) => {
        console.error('Could not mark live viewer as left:', err)
      })
    }
  }, [id, session?.SessionStatus])

  const addToCart = async (product) => {
    try {
      setAddingProductId(product.ProductID)
      setError('')
      setMessage('')
      await cartService.addToCart({ productId: product.ProductID, quantity: 1 })
      setMessage(`${product.ProductName} added to your cart.`)
    } catch (err) {
      setError(err.response?.data?.error || err.response?.data?.message || 'Could not add this product to your cart.')
    } finally {
      setAddingProductId(null)
    }
  }

  if (loading) return <Loader />

  if (!session) {
    return (
      <div className="container" style={{ padding: '2rem 0' }}>
        <div className="alert error">{error || 'Live session not found.'}</div>
        <Link to="/live-shopping">Back to live shopping</Link>
      </div>
    )
  }

  const products = session.products || []

  return (
    <div className="container" style={{ padding: '2rem 0', maxWidth: '1100px' }}>
      <Link to="/live-shopping">← Live shopping</Link>
      <div className="card" style={{ marginTop: '1rem' }}>
        <h1>{session.Title || session.SessionTitle}</h1>
        <p style={{ color: 'var(--text-secondary)' }}>
          {session.BusinessName} · {session.SessionStatus}
          {session.SessionStatus === 'Live' && ` · ${Number(session.ViewerCount || session.CurrentViewers || 0)} watching`}
        </p>
        {session.Description && <p>{session.Description}</p>}

        {session.StreamURL ? (
          <p>
            <a href={session.StreamURL} target="_blank" rel="noreferrer">
              Open seller&apos;s live stream
            </a>
          </p>
        ) : (
          <p className="alert">The seller has not added a stream link yet.</p>
        )}
      </div>

      {error && <div className="alert error" style={{ marginTop: '1rem' }}>{error}</div>}
      {message && <div className="alert success" style={{ marginTop: '1rem' }}>{message}</div>}

      <h2 style={{ margin: '2rem 0 1rem' }}>Featured products</h2>
      {products.length === 0 ? (
        <div className="card">No products have been added to this session.</div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '1rem' }}>
          {products.map((product) => {
            const imageUrl = getProductImageUrl(product.PrimaryImage)
            const price = product.SpecialPrice ?? product.Price
            return (
              <article className="card" key={product.SessionProductID}>
                {imageUrl && (
                  <img
                    src={imageUrl}
                    alt={product.ProductName}
                    style={{ width: '100%', height: '180px', objectFit: 'cover', borderRadius: 'var(--radius-md)' }}
                  />
                )}
                <h3>{product.ProductName}</h3>
                <p>{product.Description}</p>
                <p style={{ fontWeight: 700 }}>{price} ETB</p>
                <button
                  type="button"
                  disabled={addingProductId === product.ProductID || Number(product.StockQuantity) < 1}
                  onClick={() => addToCart(product)}
                >
                  {Number(product.StockQuantity) < 1
                    ? 'Out of stock'
                    : addingProductId === product.ProductID
                      ? 'Adding...'
                      : 'Add to cart'}
                </button>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default LiveShoppingSession
