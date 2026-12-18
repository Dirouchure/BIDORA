import { Link } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { useLanguage } from '../contexts/LanguageContext'

function Home() {
  const { t } = useLanguage()
  const [currentSlide, setCurrentSlide] = useState(0)
  const [stats, setStats] = useState({
    products: 1000,
    sellers: 150,
    orders: 5000
  })

  const slides = [
    {
      title: 'Welcome to BIDORA',
      subtitle: 'Your Bilingual Marketplace for Buying and Selling',
      emoji: '🛍️',
      gradient: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
    },
    {
      title: 'Live Shopping Experience',
      subtitle: 'Watch live product demos and grab exclusive deals',
      emoji: '📺',
      gradient: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)'
    },
    {
      title: 'Exciting Auctions',
      subtitle: 'Bid on unique items and win amazing deals',
      emoji: '🔨',
      gradient: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)'
    }
  ]

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length)
    }, 5000)
    return () => clearInterval(timer)
  }, [])

  return (
    <div className="home-page" style={{ backgroundColor: '#f9fafb' }}>
      <div className="container">
        {/* Hero Carousel */}
        <section style={{
          background: slides[currentSlide].gradient,
          padding: '5rem 3rem',
          borderRadius: 'var(--radius-xl)',
          marginBottom: '3rem',
          color: 'white',
          position: 'relative',
          overflow: 'hidden',
          boxShadow: '0 25px 70px rgba(0, 0, 0, 0.3)',
          minHeight: '500px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}>
          {/* Animated Background */}
          <div style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'radial-gradient(circle at 50% 50%, rgba(255,255,255,0.1) 0%, transparent 70%)',
            animation: 'pulse 6s ease-in-out infinite'
          }}></div>

          {/* Content */}
          <div style={{
            position: 'relative',
            zIndex: 1,
            textAlign: 'center',
            animation: 'fadeIn 0.8s ease-out'
          }}>
            <div style={{
              fontSize: '8rem',
              marginBottom: '1.5rem',
              animation: 'bounce 2s ease-in-out infinite'
            }}>
              {slides[currentSlide].emoji}
            </div>
            <h1 style={{
              fontSize: '4rem',
              marginBottom: '1rem',
              textShadow: '3px 3px 6px rgba(0,0,0,0.3)',
              lineHeight: '1.2'
            }}>
              {slides[currentSlide].title}
            </h1>
            <p style={{
              fontSize: '1.5rem',
              opacity: 0.95,
              marginBottom: '3rem',
              textShadow: '2px 2px 4px rgba(0,0,0,0.2)'
            }}>
              {slides[currentSlide].subtitle}
            </p>

            {/* CTA Buttons */}
            <div style={{
              display: 'flex',
              gap: '1.5rem',
              justifyContent: 'center',
              flexWrap: 'wrap'
            }}>
              <Link to="/products">
                <button style={{
                  fontSize: '1.2rem',
                  padding: '1.25rem 3rem',
                  backgroundColor: 'white',
                  color: '#667eea',
                  fontWeight: '700',
                  boxShadow: '0 10px 30px rgba(0,0,0,0.3)',
                  transition: 'all 0.3s ease'
                }}>
                  🛍️ Browse Products
                </button>
              </Link>
              <Link to="/register">
                <button style={{
                  fontSize: '1.2rem',
                  padding: '1.25rem 3rem',
                  backgroundColor: 'rgba(255,255,255,0.2)',
                  color: 'white',
                  border: '2px solid white',
                  fontWeight: '700',
                  backdropFilter: 'blur(10px)',
                  transition: 'all 0.3s ease'
                }}>
                  🚀 Start Selling
                </button>
              </Link>
            </div>
          </div>

          {/* Slide Indicators */}
          <div style={{
            position: 'absolute',
            bottom: '30px',
            left: '50%',
            transform: 'translateX(-50%)',
            display: 'flex',
            gap: '1rem',
            zIndex: 2
          }}>
            {slides.map((_, index) => (
              <button
                key={index}
                onClick={() => setCurrentSlide(index)}
                style={{
                  width: currentSlide === index ? '40px' : '12px',
                  height: '12px',
                  borderRadius: '6px',
                  backgroundColor: currentSlide === index ? 'white' : 'rgba(255,255,255,0.4)',
                  border: 'none',
                  cursor: 'pointer',
                  transition: 'all 0.4s ease',
                  boxShadow: currentSlide === index ? '0 4px 12px rgba(0,0,0,0.3)' : 'none'
                }}
              ></button>
            ))}
          </div>
        </section>

        {/* Stats Section */}
        <section style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
          gap: '2rem',
          marginBottom: '4rem'
        }}>
          <div style={{
            backgroundColor: 'white',
            padding: '2.5rem',
            borderRadius: 'var(--radius-xl)',
            textAlign: 'center',
            boxShadow: 'var(--shadow-lg)',
            border: '2px solid #e5e7eb',
            transition: 'transform 0.3s ease',
            cursor: 'default'
          }} className="stat-card">
            <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>📦</div>
            <div style={{ fontSize: '3rem', fontWeight: '800', color: 'var(--primary)', marginBottom: '0.5rem' }}>
              {stats.products.toLocaleString()}+
            </div>
            <div style={{ fontSize: '1.1rem', color: 'var(--text-secondary)', fontWeight: '600' }}>
              Products Available
            </div>
          </div>

          <div style={{
            backgroundColor: 'white',
            padding: '2.5rem',
            borderRadius: 'var(--radius-xl)',
            textAlign: 'center',
            boxShadow: 'var(--shadow-lg)',
            border: '2px solid #e5e7eb',
            transition: 'transform 0.3s ease'
          }} className="stat-card">
            <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>🏪</div>
            <div style={{ fontSize: '3rem', fontWeight: '800', color: '#10b981', marginBottom: '0.5rem' }}>
              {stats.sellers.toLocaleString()}+
            </div>
            <div style={{ fontSize: '1.1rem', color: 'var(--text-secondary)', fontWeight: '600' }}>
              Trusted Sellers
            </div>
          </div>

          <div style={{
            backgroundColor: 'white',
            padding: '2.5rem',
            borderRadius: 'var(--radius-xl)',
            textAlign: 'center',
            boxShadow: 'var(--shadow-lg)',
            border: '2px solid #e5e7eb',
            transition: 'transform 0.3s ease'
          }} className="stat-card">
            <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>✅</div>
            <div style={{ fontSize: '3rem', fontWeight: '800', color: '#f59e0b', marginBottom: '0.5rem' }}>
              {stats.orders.toLocaleString()}+
            </div>
            <div style={{ fontSize: '1.1rem', color: 'var(--text-secondary)', fontWeight: '600' }}>
              Orders Completed
            </div>
          </div>
        </section>

        {/* Features Grid */}
        <section style={{ marginBottom: '4rem' }}>
          <h2 style={{
            fontSize: '2.5rem',
            textAlign: 'center',
            marginBottom: '3rem',
            color: 'var(--text-primary)'
          }}>
            🌟 Explore Our Features
          </h2>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: '2rem'
          }}>
            <div className="feature-card" style={{
              backgroundColor: 'white',
              padding: '2.5rem',
              borderRadius: 'var(--radius-xl)',
              textAlign: 'center',
              boxShadow: 'var(--shadow-lg)',
              border: '2px solid #e5e7eb',
              transition: 'all 0.4s ease',
              cursor: 'pointer'
            }}>
              <div style={{
                fontSize: '5rem',
                marginBottom: '1.5rem',
                animation: 'bounce 2s ease-in-out infinite'
              }}>🛍️</div>
              <h3 style={{ fontSize: '1.5rem', marginBottom: '1rem', fontWeight: '700' }}>
                Shop Products
              </h3>
              <p style={{
                color: 'var(--text-secondary)',
                marginBottom: '2rem',
                lineHeight: '1.7',
                fontSize: '1.05rem'
              }}>
                Browse thousands of products from local sellers across Ethiopia with secure payments
              </p>
              <Link to="/products">
                <button style={{ width: '100%', padding: '1rem', fontSize: '1.05rem', fontWeight: '600' }}>
                  Explore Products →
                </button>
              </Link>
            </div>

            <div className="feature-card" style={{
              backgroundColor: 'white',
              padding: '2.5rem',
              borderRadius: 'var(--radius-xl)',
              textAlign: 'center',
              boxShadow: 'var(--shadow-lg)',
              border: '2px solid #e5e7eb',
              transition: 'all 0.4s ease'
            }}>
              <div style={{
                fontSize: '5rem',
                marginBottom: '1.5rem',
                animation: 'bounce 2s ease-in-out infinite',
                animationDelay: '0.2s'
              }}>📺</div>
              <h3 style={{ fontSize: '1.5rem', marginBottom: '1rem', fontWeight: '700' }}>
                Live Shopping
              </h3>
              <p style={{
                color: 'var(--text-secondary)',
                marginBottom: '2rem',
                lineHeight: '1.7',
                fontSize: '1.05rem'
              }}>
                Join live shopping sessions and get exclusive deals in real-time with interactive demos
              </p>
              <Link to="/live-shopping">
                <button className="outline" style={{ width: '100%', padding: '1rem', fontSize: '1.05rem', fontWeight: '600' }}>
                  View Live Sessions →
                </button>
              </Link>
            </div>

            <div className="feature-card" style={{
              backgroundColor: 'white',
              padding: '2.5rem',
              borderRadius: 'var(--radius-xl)',
              textAlign: 'center',
              boxShadow: 'var(--shadow-lg)',
              border: '2px solid #e5e7eb',
              transition: 'all 0.4s ease'
            }}>
              <div style={{
                fontSize: '5rem',
                marginBottom: '1.5rem',
                animation: 'bounce 2s ease-in-out infinite',
                animationDelay: '0.4s'
              }}>🔨</div>
              <h3 style={{ fontSize: '1.5rem', marginBottom: '1rem', fontWeight: '700' }}>
                Auctions
              </h3>
              <p style={{
                color: 'var(--text-secondary)',
                marginBottom: '2rem',
                lineHeight: '1.7',
                fontSize: '1.05rem'
              }}>
                Bid on unique items and win amazing deals through our competitive auction system
              </p>
              <Link to="/auctions">
                <button className="outline" style={{ width: '100%', padding: '1rem', fontSize: '1.05rem', fontWeight: '600' }}>
                  Browse Auctions →
                </button>
              </Link>
            </div>

            <div className="feature-card" style={{
              backgroundColor: 'white',
              padding: '2.5rem',
              borderRadius: 'var(--radius-xl)',
              textAlign: 'center',
              boxShadow: 'var(--shadow-lg)',
              border: '2px solid #e5e7eb',
              transition: 'all 0.4s ease'
            }}>
              <div style={{
                fontSize: '5rem',
                marginBottom: '1.5rem'
              }}>🌐</div>
              <h3 style={{ fontSize: '1.5rem', marginBottom: '1rem', fontWeight: '700' }}>
                Bilingual Support
              </h3>
              <p style={{
                color: 'var(--text-secondary)',
                marginBottom: '2rem',
                lineHeight: '1.7',
                fontSize: '1.05rem'
              }}>
                Available in English and Afaan Oromoo for your convenience and accessibility
              </p>
              <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
                <span style={{
                  backgroundColor: 'var(--primary)',
                  color: 'white',
                  padding: '0.6rem 1.5rem',
                  borderRadius: 'var(--radius-full)',
                  fontWeight: '700',
                  fontSize: '0.95rem'
                }}>
                  English
                </span>
                <span style={{
                  backgroundColor: '#10b981',
                  color: 'white',
                  padding: '0.6rem 1.5rem',
                  borderRadius: 'var(--radius-full)',
                  fontWeight: '700',
                  fontSize: '0.95rem'
                }}>
                  Afaan Oromoo
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Why Choose BIDORA */}
        <section style={{
          marginTop: '5rem',
          marginBottom: '4rem',
          padding: '4rem 3rem',
          background: 'linear-gradient(135deg, #f3f4f6 0%, #e5e7eb 100%)',
          borderRadius: 'var(--radius-xl)',
          border: '2px solid var(--gray-200)'
        }}>
          <h2 style={{
            fontSize: '2.5rem',
            textAlign: 'center',
            marginBottom: '3rem',
            color: 'var(--text-primary)'
          }}>
            💎 Why Choose BIDORA?
          </h2>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: '2.5rem'
          }}>
            <div style={{
              backgroundColor: 'white',
              padding: '2rem',
              borderRadius: 'var(--radius-lg)',
              boxShadow: 'var(--shadow-md)'
            }}>
              <div style={{ fontSize: '3.5rem', marginBottom: '1rem' }}>🛡️</div>
              <h4 style={{ fontSize: '1.3rem', marginBottom: '0.75rem', fontWeight: '700' }}>
                Secure Transactions
              </h4>
              <p style={{ color: 'var(--text-secondary)', lineHeight: '1.7', fontSize: '1.05rem' }}>
                Your payments and data are protected with industry-standard security measures
              </p>
            </div>

            <div style={{
              backgroundColor: 'white',
              padding: '2rem',
              borderRadius: 'var(--radius-lg)',
              boxShadow: 'var(--shadow-md)'
            }}>
              <div style={{ fontSize: '3.5rem', marginBottom: '1rem' }}>📦</div>
              <h4 style={{ fontSize: '1.3rem', marginBottom: '0.75rem', fontWeight: '700' }}>
                Fast Delivery
              </h4>
              <p style={{ color: 'var(--text-secondary)', lineHeight: '1.7', fontSize: '1.05rem' }}>
                Get your orders delivered quickly with our reliable delivery network across Ethiopia
              </p>
            </div>

            <div style={{
              backgroundColor: 'white',
              padding: '2rem',
              borderRadius: 'var(--radius-lg)',
              boxShadow: 'var(--shadow-md)'
            }}>
              <div style={{ fontSize: '3.5rem', marginBottom: '1rem' }}>💬</div>
              <h4 style={{ fontSize: '1.3rem', marginBottom: '0.75rem', fontWeight: '700' }}>
                24/7 Support
              </h4>
              <p style={{ color: 'var(--text-secondary)', lineHeight: '1.7', fontSize: '1.05rem' }}>
                Our customer support team is always ready to help you with any questions
              </p>
            </div>
          </div>
        </section>
      </div>

      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.8; transform: scale(0.98); }
        }
        
        @keyframes bounce {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-15px); }
        }
        
        @keyframes fadeIn {
          from { opacity: 0; transform: scale(0.95); }
          to { opacity: 1; transform: scale(1); }
        }
        
        .stat-card:hover {
          transform: translateY(-10px) scale(1.05);
          box-shadow: 0 20px 50px rgba(0,0,0,0.15);
        }
        
        .feature-card:hover {
          transform: translateY(-10px) scale(1.03);
          box-shadow: 0 25px 60px rgba(0,0,0,0.2);
          border-color: var(--primary);
        }
        
        button {
          transition: all 0.3s ease;
        }
        
        button:hover:not(:disabled) {
          transform: translateY(-3px);
          box-shadow: 0 10px 25px rgba(0,0,0,0.2);
        }
        
        button:active:not(:disabled) {
          transform: translateY(0);
        }
      `}</style>
    </div>
  )
}

export default Home
