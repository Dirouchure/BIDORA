import { useState, useEffect, useMemo } from 'react'
import { Link } from 'react-router-dom'
import Loader from '../components/Loader'
import authService from '../services/authService'
import liveShoppingService from '../services/liveShoppingService'
import productService from '../services/productService'

function LiveShopping() {
  const [sessions, setSessions] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [statusMessage, setStatusMessage] = useState('')
  const [filter, setFilter] = useState('live') // live, upcoming, ended
  const [viewMode, setViewMode] = useState('grid') // grid, list
  const [searchQuery, setSearchQuery] = useState('')
  const [appliedSearch, setAppliedSearch] = useState('')
  const [sortBy, setSortBy] = useState('viewers') // viewers, time, products
  const [user] = useState(() => authService.getUser())
  const isSeller = authService.isAuthenticated() && user?.role?.toLowerCase() === 'seller'
  const [sessionForm, setSessionForm] = useState({ title: '', description: '', scheduledStartTime: '', streamURL: '' })
  const [sellerProducts, setSellerProducts] = useState([])
  const [selectedProductIds, setSelectedProductIds] = useState([])
  const [creating, setCreating] = useState(false)
  const [startingSessionId, setStartingSessionId] = useState(null)
  const [endingSessionId, setEndingSessionId] = useState(null)

  useEffect(() => {
    fetchLiveSessions()
  }, [])

  useEffect(() => {
    const intervalId = window.setInterval(() => fetchLiveSessions(false), 15000)
    return () => window.clearInterval(intervalId)
  }, [])

  useEffect(() => {
    if (!isSeller || !user?.userId) return
    productService.getSellerProducts(user.userId)
      .then((result) => setSellerProducts(result.products || []))
      .catch((err) => setError(err.response?.data?.error || 'Could not load your products for the session.'))
  }, [isSeller, user])

  const fetchLiveSessions = async (showLoader = true) => {
    try {
      if (showLoader) setLoading(true)
      const result = await liveShoppingService.getSessions({ page: 1, limit: 100 })
      if (!Array.isArray(result?.sessions)) {
        throw new Error('The live sessions API returned an invalid response.')
      }
      setSessions(result.sessions)
      setError('')
    } catch (err) {
      console.error('Error fetching live sessions:', err)
      setError(err.response?.data?.error || 'Failed to load live sessions. Please try again.')
    } finally {
      if (showLoader) setLoading(false)
    }
  }

  const filteredSessions = useMemo(() => {
    const query = appliedSearch.trim().toLowerCase()
    const filtered = sessions.filter((session) => {
      if (filter === 'live' && session.SessionStatus !== 'Live') return false
      if (filter === 'upcoming' && session.SessionStatus !== 'Scheduled') return false
      if (filter === 'ended' && session.SessionStatus !== 'Ended') return false
      if (!query) return true
      return [session.Title, session.SellerName, session.Description]
        .some((value) => String(value || '').toLowerCase().includes(query))
    })

    return filtered.sort((a, b) => {
      if (sortBy === 'viewers') return Number(b.ViewerCount || 0) - Number(a.ViewerCount || 0)
      if (sortBy === 'products') return Number(b.ProductCount || 0) - Number(a.ProductCount || 0)
      return new Date(a.ScheduledStartTime) - new Date(b.ScheduledStartTime)
    })
  }, [sessions, filter, appliedSearch, sortBy])

  const getTimeRemaining = (startTime) => {
    const now = new Date()
    const start = new Date(startTime)
    const diff = start - now

    if (diff <= 0) return 'Starting now...'

    const days = Math.floor(diff / (1000 * 60 * 60 * 24))
    const hours = Math.floor(diff / (1000 * 60 * 60))
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))

    if (days > 0) return `Starts in ${days} day${days > 1 ? 's' : ''}`
    if (hours > 0) return `Starts in ${hours}h ${minutes}m`
    return `Starts in ${minutes} minutes`
  }

  const handleSearch = () => {
    setAppliedSearch(searchQuery)
  }

  const handleCreateSession = async (event) => {
    event.preventDefault()
    setError('')
    setStatusMessage('')
    try {
      setCreating(true)
      await liveShoppingService.createSession({
        ...sessionForm,
        scheduledStartTime: new Date(sessionForm.scheduledStartTime).toISOString(),
        productIds: selectedProductIds.map(Number)
      })
      setStatusMessage('Live session scheduled.')
      setSessionForm({ title: '', description: '', scheduledStartTime: '', streamURL: '' })
      setSelectedProductIds([])
      await fetchLiveSessions()
    } catch (err) {
      setError(err.response?.data?.error || 'Could not schedule the live session.')
    } finally {
      setCreating(false)
    }
  }

  const handleStartSession = async (sessionId) => {
    setError('')
    setStatusMessage('')
    try {
      setStartingSessionId(sessionId)
      await liveShoppingService.startSession(sessionId)
      setStatusMessage('Live session started.')
      await fetchLiveSessions()
    } catch (err) {
      setError(err.response?.data?.error || 'Could not start the live session.')
    } finally {
      setStartingSessionId(null)
    }
  }

  const handleEndSession = async (sessionId) => {
    setError('')
    setStatusMessage('')
    try {
      setEndingSessionId(sessionId)
      await liveShoppingService.endSession(sessionId)
      setStatusMessage('Live session ended.')
      await fetchLiveSessions()
    } catch (err) {
      setError(err.response?.data?.error || 'Could not end the live session.')
    } finally {
      setEndingSessionId(null)
    }
  }

  if (loading) {
    return <Loader />
  }

  return (
    <div className="live-shopping-page" style={{ padding: '2rem 0', minHeight: '100vh', backgroundColor: '#f9fafb' }}>
      <div className="container">
        {/* Animated Header */}
        <div style={{
          textAlign: 'center',
          marginBottom: '3rem',
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          padding: '4rem 2rem',
          borderRadius: 'var(--radius-xl)',
          color: 'white',
          position: 'relative',
          overflow: 'hidden',
          boxShadow: '0 20px 60px rgba(102, 126, 234, 0.3)'
        }}>
          <div style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'radial-gradient(circle at 30% 50%, rgba(255,255,255,0.1) 0%, transparent 50%)',
            animation: 'pulse 4s ease-in-out infinite'
          }}></div>
          
          <h1 style={{
            fontSize: '3.5rem',
            marginBottom: '1rem',
            textShadow: '2px 2px 4px rgba(0,0,0,0.3)',
            position: 'relative',
            zIndex: 1,
            animation: 'fadeInDown 0.6s ease-out'
          }}>
            📺 Live Shopping Experience
          </h1>
          <p style={{
            fontSize: '1.3rem',
            opacity: 0.95,
            position: 'relative',
            zIndex: 1,
            animation: 'fadeInUp 0.8s ease-out'
          }}>
            Watch live product demonstrations, chat with sellers, and grab exclusive deals!
          </p>

          {/* Stats Bar */}
          <div style={{
            display: 'flex',
            justifyContent: 'center',
            gap: '3rem',
            marginTop: '2rem',
            position: 'relative',
            zIndex: 1
          }}>
            <div>
              <div style={{ fontSize: '2rem', fontWeight: '700' }}>
                {sessions.filter(s => s.SessionStatus === 'Live').length}
              </div>
              <div style={{ fontSize: '0.9rem', opacity: 0.9 }}>Live Now</div>
            </div>
            <div>
              <div style={{ fontSize: '2rem', fontWeight: '700' }}>
                {sessions.reduce((acc, s) => acc + (s.SessionStatus === 'Live' ? Number(s.ViewerCount || 0) : 0), 0).toLocaleString()}
              </div>
              <div style={{ fontSize: '0.9rem', opacity: 0.9 }}>Total Viewers</div>
            </div>
            <div>
              <div style={{ fontSize: '2rem', fontWeight: '700' }}>
                {sessions.filter(s => s.SessionStatus === 'Scheduled').length}
              </div>
              <div style={{ fontSize: '0.9rem', opacity: 0.9 }}>Upcoming</div>
            </div>
          </div>
        </div>

        {/* Search and Controls */}
        <div style={{
          backgroundColor: 'white',
          padding: '1.5rem',
          borderRadius: 'var(--radius-lg)',
          marginBottom: '2rem',
          boxShadow: 'var(--shadow-md)',
          display: 'flex',
          gap: '1rem',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}>
          <div style={{ display: 'flex', gap: '1rem', flex: 1, minWidth: '300px' }}>
            <input
              type="search"
              placeholder="🔍 Search sessions, sellers, categories..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
              style={{
                flex: 1,
                padding: '0.75rem 1rem',
                borderRadius: 'var(--radius-md)',
                border: '2px solid var(--gray-300)',
                fontSize: '1rem'
              }}
            />
            <button onClick={handleSearch} style={{ padding: '0.75rem 1.5rem' }}>
              Search
            </button>
          </div>

          <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              style={{ padding: '0.75rem 1rem', borderRadius: 'var(--radius-md)' }}
            >
              <option value="viewers">Most Viewers</option>
              <option value="time">Start Time</option>
              <option value="products">Most Products</option>
            </select>

            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button
                className={viewMode === 'grid' ? '' : 'outline'}
                onClick={() => setViewMode('grid')}
                style={{ padding: '0.75rem' }}
                title="Grid View"
              >
                🔲
              </button>
              <button
                className={viewMode === 'list' ? '' : 'outline'}
                onClick={() => setViewMode('list')}
                style={{ padding: '0.75rem' }}
                title="List View"
              >
                📄
              </button>
            </div>
          </div>
        </div>

        {isSeller && (
          <div className="card" style={{ marginBottom: '2rem' }}>
            <h2>Schedule a live session</h2>
            <form onSubmit={handleCreateSession} style={{ display: 'grid', gap: '1rem' }}>
              <input
                type="text"
                value={sessionForm.title}
                onChange={(event) => setSessionForm({ ...sessionForm, title: event.target.value })}
                placeholder="Session title"
                maxLength={255}
                required
              />
              <textarea
                value={sessionForm.description}
                onChange={(event) => setSessionForm({ ...sessionForm, description: event.target.value })}
                placeholder="Description (optional)"
                rows={3}
              />
              <label>
                Start time
                <input
                  type="datetime-local"
                  value={sessionForm.scheduledStartTime}
                  onChange={(event) => setSessionForm({ ...sessionForm, scheduledStartTime: event.target.value })}
                  required
                />
              </label>
              <label>
                Stream URL (optional)
                <input
                  type="url"
                  value={sessionForm.streamURL}
                  onChange={(event) => setSessionForm({ ...sessionForm, streamURL: event.target.value })}
                  placeholder="https://..."
                />
              </label>
              <fieldset style={{ border: '1px solid var(--gray-300)', borderRadius: 'var(--radius-md)', padding: '1rem' }}>
                <legend>Products to feature</legend>
                {sellerProducts.length === 0 ? (
                  <p style={{ margin: 0 }}>No seller products available to feature.</p>
                ) : sellerProducts.map((product) => (
                  <label key={product.ProductID} style={{ display: 'block', margin: '0.5rem 0' }}>
                    <input
                      type="checkbox"
                      checked={selectedProductIds.includes(product.ProductID)}
                      onChange={(event) => {
                        setSelectedProductIds((current) => event.target.checked
                          ? [...current, product.ProductID]
                          : current.filter((productId) => productId !== product.ProductID))
                      }}
                    />
                    {' '}{product.ProductName}
                  </label>
                ))}
              </fieldset>
              <button type="submit" disabled={creating}>
                {creating ? 'Scheduling...' : 'Schedule session'}
              </button>
            </form>
          </div>
        )}

        {/* Filters */}
        <div style={{
          display: 'flex',
          gap: '1rem',
          marginBottom: '2rem',
          justifyContent: 'center',
          flexWrap: 'wrap'
        }}>
          <button
            className={filter === 'live' ? '' : 'outline'}
            onClick={() => setFilter('live')}
            style={{
              padding: '0.875rem 2.5rem',
              fontSize: '1.1rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              backgroundColor: filter === 'live' ? '#ef4444' : 'white',
              border: filter === 'live' ? 'none' : '2px solid var(--gray-300)',
              fontWeight: '600',
              transition: 'all 0.3s ease',
              transform: filter === 'live' ? 'scale(1.05)' : 'scale(1)'
            }}
          >
            <span style={{
              width: '10px',
              height: '10px',
              backgroundColor: filter === 'live' ? 'white' : '#ef4444',
              borderRadius: '50%',
              animation: filter === 'live' ? 'pulse 1.5s infinite' : 'none'
            }}></span>
            Live Now
          </button>
          <button
            className={filter === 'upcoming' ? '' : 'outline'}
            onClick={() => setFilter('upcoming')}
            style={{
              padding: '0.875rem 2.5rem',
              fontSize: '1.1rem',
              fontWeight: '600',
              transition: 'all 0.3s ease',
              transform: filter === 'upcoming' ? 'scale(1.05)' : 'scale(1)'
            }}
          >
            📅 Upcoming
          </button>
          <button
            className={filter === 'ended' ? '' : 'outline'}
            onClick={() => setFilter('ended')}
            style={{
              padding: '0.875rem 2.5rem',
              fontSize: '1.1rem',
              fontWeight: '600',
              transition: 'all 0.3s ease',
              transform: filter === 'ended' ? 'scale(1.05)' : 'scale(1)'
            }}
          >
            📼 Past Sessions
          </button>
        </div>

        {/* Error Message */}
        {error && (
          <div className="alert error animate-fade-in" style={{ marginBottom: '2rem' }}>{error}</div>
        )}
        {statusMessage && (
          <div className="alert success animate-fade-in" style={{ marginBottom: '2rem' }}>{statusMessage}</div>
        )}

        {/* Sessions Grid/List */}
        {filteredSessions.length === 0 ? (
          <div className="card animate-fade-in" style={{
            textAlign: 'center',
            padding: '5rem 2rem',
            backgroundColor: 'white'
          }}>
            <div style={{ fontSize: '6rem', marginBottom: '1.5rem', animation: 'bounce 2s infinite' }}>📺</div>
            <h2 style={{ marginBottom: '0.75rem', fontSize: '2rem' }}>No {filter} sessions</h2>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem', fontSize: '1.1rem' }}>
              {filter === 'live' && 'No live sessions right now. Check upcoming sessions!'}
              {filter === 'upcoming' && 'No upcoming sessions scheduled yet. Check back soon!'}
              {filter === 'ended' && 'No past sessions available to watch.'}
            </p>
            {filter !== 'upcoming' && (
              <button onClick={() => setFilter('upcoming')} style={{ padding: '1rem 2rem', fontSize: '1.1rem' }}>
                View Upcoming Sessions
              </button>
            )}
          </div>
        ) : (
          <div style={{
            display: viewMode === 'grid' ? 'grid' : 'flex',
            gridTemplateColumns: viewMode === 'grid' ? 'repeat(auto-fill, minmax(380px, 1fr))' : '1fr',
            flexDirection: viewMode === 'list' ? 'column' : 'row',
            gap: '2rem'
          }}>
            {filteredSessions.map((session, index) => (
              <div
                key={session.SessionID}
                className="card animate-fade-in"
                style={{
                  position: 'relative',
                  overflow: 'hidden',
                  transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
                  cursor: 'pointer',
                  animationDelay: `${index * 0.1}s`,
                  display: viewMode === 'list' ? 'flex' : 'block',
                  gap: viewMode === 'list' ? '2rem' : '0',
                  backgroundColor: 'white'
                }}
              >
                {/* Promoted Badge */}
                {session.IsPromoted && (
                  <div style={{
                    position: 'absolute',
                    top: '15px',
                    left: '15px',
                    background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
                    color: 'white',
                    padding: '0.4rem 0.9rem',
                    borderRadius: 'var(--radius-full)',
                    fontWeight: '700',
                    fontSize: '0.75rem',
                    zIndex: 10,
                    boxShadow: '0 4px 12px rgba(245, 158, 11, 0.4)'
                  }}>
                    ⭐ PROMOTED
                  </div>
                )}

                {/* Status Badge */}
                {session.SessionStatus === 'Live' && (
                  <div style={{
                    position: 'absolute',
                    top: '15px',
                    right: '15px',
                    backgroundColor: '#ef4444',
                    color: 'white',
                    padding: '0.6rem 1.2rem',
                    borderRadius: 'var(--radius-full)',
                    fontWeight: '700',
                    fontSize: '0.875rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    zIndex: 10,
                    animation: 'pulse 2s infinite',
                    boxShadow: '0 4px 12px rgba(239, 68, 68, 0.4)'
                  }}>
                    <span style={{
                      width: '8px',
                      height: '8px',
                      backgroundColor: 'white',
                      borderRadius: '50%',
                      animation: 'pulse 1s infinite'
                    }}></span>
                    LIVE
                  </div>
                )}

                {/* Thumbnail */}
                <div style={{
                  width: viewMode === 'list' ? '350px' : '100%',
                  height: viewMode === 'list' ? '220px' : '240px',
                  flexShrink: 0,
                  backgroundColor: 'var(--gray-200)',
                  backgroundImage: session.ThumbnailURL ? `url(${session.ThumbnailURL})` : 
                    'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                  borderRadius: 'var(--radius-md)',
                  marginBottom: viewMode === 'grid' ? '1.5rem' : '0',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  position: 'relative',
                  overflow: 'hidden'
                }}>
                  {!session.ThumbnailURL && (
                    <div style={{ fontSize: '5rem', filter: 'brightness(0) invert(1)', opacity: 0.8 }}>📺</div>
                  )}
                  
                  {/* Viewer Count for Live Sessions */}
                  {session.SessionStatus === 'Live' && (
                    <div style={{
                      position: 'absolute',
                      bottom: '12px',
                      left: '12px',
                      backgroundColor: 'rgba(0,0,0,0.75)',
                      backdropFilter: 'blur(10px)',
                      color: 'white',
                      padding: '0.6rem 1.2rem',
                      borderRadius: 'var(--radius-md)',
                      fontSize: '0.95rem',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.6rem',
                      fontWeight: '600'
                    }}>
                      👥 {Number(session.ViewerCount || 0).toLocaleString()} watching
                    </div>
                  )}

                  {/* Discount Badge */}
                  {session.DiscountPercentage > 0 && (
                    <div style={{
                      position: 'absolute',
                      bottom: '12px',
                      right: '12px',
                      background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                      color: 'white',
                      padding: '0.6rem 1.2rem',
                      borderRadius: 'var(--radius-md)',
                      fontSize: '1rem',
                      fontWeight: '700',
                      boxShadow: '0 4px 12px rgba(16, 185, 129, 0.4)'
                    }}>
                      🎁 {session.DiscountPercentage}% OFF
                    </div>
                  )}
                </div>

                {/* Session Info */}
                <div style={{ flex: 1 }}>
                  <h3 style={{
                    fontSize: '1.3rem',
                    fontWeight: '700',
                    marginBottom: '0.75rem',
                    color: 'var(--text-primary)',
                    lineHeight: '1.4'
                  }}>
                    {session.Title}
                  </h3>

                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.6rem',
                    marginBottom: '1rem',
                    color: 'var(--text-secondary)',
                    fontSize: '1rem'
                  }}>
                    <span>🏪</span>
                    <span style={{ fontWeight: '600', color: 'var(--primary)' }}>{session.SellerName}</span>
                  </div>

                  <p style={{
                    color: 'var(--text-secondary)',
                    fontSize: '0.95rem',
                    lineHeight: '1.6',
                    marginBottom: '1.25rem',
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden'
                  }}>
                    {session.Description}
                  </p>

                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: '1.25rem',
                    paddingTop: '1.25rem',
                    borderTop: '2px solid var(--gray-100)'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', fontSize: '0.95rem', fontWeight: '600' }}>
                      <span>📦</span>
                      <span>{session.ProductCount} products</span>
                    </div>
                    
                    {session.SessionStatus === 'Scheduled' && (
                      <div style={{
                        fontSize: '0.95rem',
                        color: 'var(--primary)',
                        fontWeight: '700',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.5rem'
                      }}>
                        ⏰ {getTimeRemaining(session.ScheduledStartTime)}
                      </div>
                    )}
                  </div>

                  <div style={{ display: 'flex', gap: '0.75rem' }}>
                    <Link to={`/live-shopping/${session.SessionID}`} style={{ flex: 1 }}>
                      <button style={{
                      width: '100%',
                      padding: '1.1rem',
                      fontSize: '1.1rem',
                      fontWeight: '700',
                      backgroundColor: session.SessionStatus === 'Live' ? '#ef4444' : 'var(--primary)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.75rem',
                      borderRadius: 'var(--radius-md)',
                      transition: 'all 0.3s ease',
                      boxShadow: session.SessionStatus === 'Live' ? 
                        '0 4px 16px rgba(239, 68, 68, 0.3)' : 
                        '0 4px 16px rgba(37, 99, 235, 0.3)'
                    }}>
                      {session.SessionStatus === 'Live' && '🔴 Watch Live Now'}
                      {session.SessionStatus === 'Scheduled' && '📅 Set Reminder & Preview'}
                      {session.SessionStatus === 'Ended' && '📼 Watch Full Replay'}
                      </button>
                    </Link>
                    {isSeller && session.SessionStatus === 'Scheduled' && (
                      <button
                        type="button"
                        disabled={startingSessionId === session.SessionID}
                        onClick={() => handleStartSession(session.SessionID)}
                      >
                        {startingSessionId === session.SessionID ? 'Starting...' : 'Start'}
                      </button>
                    )}
                    {isSeller && session.SessionStatus === 'Live' && (
                      <button
                        type="button"
                        disabled={endingSessionId === session.SessionID}
                        onClick={() => handleEndSession(session.SessionID)}
                      >
                        {endingSessionId === session.SessionID ? 'Ending...' : 'End'}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Info Section */}
        <div style={{
          marginTop: '5rem',
          padding: '3rem',
          background: 'linear-gradient(135deg, #f3f4f6 0%, #e5e7eb 100%)',
          borderRadius: 'var(--radius-xl)',
          border: '1px solid var(--gray-200)'
        }}>
          <h2 style={{ marginBottom: '2rem', textAlign: 'center', fontSize: '2.5rem' }}>
            🎥 Why Live Shopping?
          </h2>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
            gap: '2.5rem'
          }}>
            <div style={{
              textAlign: 'center',
              padding: '2rem',
              backgroundColor: 'white',
              borderRadius: 'var(--radius-lg)',
              boxShadow: 'var(--shadow-sm)',
              transition: 'transform 0.3s ease',
              cursor: 'default'
            }}
            className="info-card">
              <div style={{ fontSize: '4rem', marginBottom: '1.5rem' }}>📺</div>
              <h3 style={{ marginBottom: '1rem', fontSize: '1.3rem' }}>Watch Live</h3>
              <p style={{ color: 'var(--text-secondary)', lineHeight: '1.7' }}>
                See products demonstrated in real-time by expert sellers
              </p>
            </div>
            <div style={{
              textAlign: 'center',
              padding: '2rem',
              backgroundColor: 'white',
              borderRadius: 'var(--radius-lg)',
              boxShadow: 'var(--shadow-sm)',
              transition: 'transform 0.3s ease'
            }}
            className="info-card">
              <div style={{ fontSize: '4rem', marginBottom: '1.5rem' }}>💬</div>
              <h3 style={{ marginBottom: '1rem', fontSize: '1.3rem' }}>Ask Questions</h3>
              <p style={{ color: 'var(--text-secondary)', lineHeight: '1.7' }}>
                Chat with sellers and get instant answers to all your questions
              </p>
            </div>
            <div style={{
              textAlign: 'center',
              padding: '2rem',
              backgroundColor: 'white',
              borderRadius: 'var(--radius-lg)',
              boxShadow: 'var(--shadow-sm)',
              transition: 'transform 0.3s ease'
            }}
            className="info-card">
              <div style={{ fontSize: '4rem', marginBottom: '1.5rem' }}>🎁</div>
              <h3 style={{ marginBottom: '1rem', fontSize: '1.3rem' }}>Exclusive Deals</h3>
              <p style={{ color: 'var(--text-secondary)', lineHeight: '1.7' }}>
                Get special discounts only available during live streaming sessions
              </p>
            </div>
            <div style={{
              textAlign: 'center',
              padding: '2rem',
              backgroundColor: 'white',
              borderRadius: 'var(--radius-lg)',
              boxShadow: 'var(--shadow-sm)',
              transition: 'transform 0.3s ease'
            }}
            className="info-card">
              <div style={{ fontSize: '4rem', marginBottom: '1.5rem' }}>⚡</div>
              <h3 style={{ marginBottom: '1rem', fontSize: '1.3rem' }}>Quick Purchase</h3>
              <p style={{ color: 'var(--text-secondary)', lineHeight: '1.7' }}>
                Buy instantly with one-click checkout during the live stream
              </p>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.7; transform: scale(0.95); }
        }
        
        @keyframes fadeInDown {
          from { opacity: 0; transform: translateY(-30px); }
          to { opacity: 1; transform: translateY(0); }
        }
        
        @keyframes fadeInUp {
          from { opacity: 0; transform: translateY(30px); }
          to { opacity: 1; transform: translateY(0); }
        }
        
        @keyframes bounce {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-20px); }
        }
        
        .animate-fade-in {
          animation: fadeIn 0.5s ease-out;
        }
        
        @keyframes fadeIn {
          from { opacity: 0; transform: scale(0.95); }
          to { opacity: 1; transform: scale(1); }
        }
        
        .card:hover {
          transform: translateY(-8px) scale(1.02);
          box-shadow: 0 20px 40px rgba(0,0,0,0.12);
        }
        
        .info-card:hover {
          transform: translateY(-5px);
          box-shadow: 0 10px 30px rgba(0,0,0,0.1);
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

export default LiveShopping
