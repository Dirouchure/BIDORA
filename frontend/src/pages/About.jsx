import { Link } from 'react-router-dom'
import { useLanguage } from '../contexts/LanguageContext'
import './About.css'

function About() {
  const { t } = useLanguage()
  return (
    <div className="about-page">
      {/* Hero Section */}
      <section className="hero-section">
        <div className="hero-content">
          <div className="hero-badge">
            <span className="badge-icon">🛍️</span>
            <span className="badge-text">Ethiopia's #1 Marketplace</span>
          </div>
          <h1 className="hero-title">
            Welcome to <span className="brand-gradient">BIDORA</span>
          </h1>
          <p className="hero-subtitle">
            Your Bilingual Marketplace • Gabaa Kee Afaan Lamaan
          </p>
          <p className="hero-description">
            Connecting Ethiopian buyers and sellers through a modern, accessible, 
            and culturally inclusive e-commerce platform.
          </p>
          <div className="hero-stats">
            <div className="stat-item">
              <div className="stat-number">10,000+</div>
              <div className="stat-label">Active Users</div>
            </div>
            <div className="stat-item">
              <div className="stat-number">5,000+</div>
              <div className="stat-label">Products</div>
            </div>
            <div className="stat-item">
              <div className="stat-number">1,000+</div>
              <div className="stat-label">Sellers</div>
            </div>
            <div className="stat-item">
              <div className="stat-number">50+</div>
              <div className="stat-label">Cities</div>
            </div>
          </div>
        </div>
      </section>

      {/* Mission Section */}
      <section className="mission-section">
        <div className="container">
          <div className="section-header">
            <span className="section-badge">🎯 Our Mission</span>
            <h2>Empowering Ethiopian Commerce</h2>
            <p>Building bridges between tradition and innovation</p>
          </div>
          
          <div className="mission-grid">
            <div className="mission-card">
              <div className="mission-icon">🌍</div>
              <h3>Cultural Inclusion</h3>
              <p>
                Full bilingual support in English and Afaan Oromoo, making 
                e-commerce accessible to all Ethiopians regardless of language.
              </p>
            </div>
            <div className="mission-card">
              <div className="mission-icon">💼</div>
              <h3>Empower Entrepreneurs</h3>
              <p>
                Providing tools and opportunities for small businesses and 
                individual sellers to reach customers nationwide.
              </p>
            </div>
            <div className="mission-card">
              <div className="mission-icon">🔒</div>
              <h3>Trust & Security</h3>
              <p>
                Secure payments, verified sellers, and buyer protection to 
                ensure safe transactions for everyone.
              </p>
            </div>
            <div className="mission-card">
              <div className="mission-icon">🚀</div>
              <h3>Innovation</h3>
              <p>
                Modern features like live shopping, auctions, and real-time 
                chat bringing the future of commerce to Ethiopia.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="features-section">
        <div className="container">
          <div className="section-header">
            <span className="section-badge">✨ Platform Features</span>
            <h2>Everything You Need in One Place</h2>
            <p>A complete e-commerce solution designed for Ethiopians</p>
          </div>

          <div className="features-grid">
            <div className="feature-card">
              <div className="feature-icon">🛒</div>
              <h3>Traditional Marketplace</h3>
              <p>Browse thousands of products across multiple categories</p>
              <ul className="feature-list">
                <li>✓ Electronics & Gadgets</li>
                <li>✓ Fashion & Clothing</li>
                <li>✓ Home & Garden</li>
                <li>✓ Sports & Fitness</li>
                <li>✓ Books & Education</li>
              </ul>
            </div>

            <div className="feature-card featured">
              <div className="featured-badge">🔥 Popular</div>
              <div className="feature-icon">📺</div>
              <h3>Live Shopping</h3>
              <p>Interactive shopping experiences in real-time</p>
              <ul className="feature-list">
                <li>✓ Live video streaming</li>
                <li>✓ Real-time chat with sellers</li>
                <li>✓ Exclusive live deals</li>
                <li>✓ Product demonstrations</li>
                <li>✓ Q&A sessions</li>
              </ul>
            </div>

            <div className="feature-card">
              <div className="feature-icon">⚖️</div>
              <h3>Auction System</h3>
              <p>Bid on unique and valuable items</p>
              <ul className="feature-list">
                <li>✓ Timed auctions</li>
                <li>✓ Automatic bidding</li>
                <li>✓ Real-time updates</li>
                <li>✓ Rare & collectible items</li>
              </ul>
            </div>

            <div className="feature-card">
              <div className="feature-icon">💳</div>
              <h3>Multiple Payment Options</h3>
              <p>Pay securely using your preferred method</p>
              <ul className="feature-list">
                <li>✓ Telebirr</li>
                <li>✓ CBE Birr</li>
                <li>✓ e-Birr</li>
                <li>✓ Awash Birr</li>
                <li>✓ Amole</li>
              </ul>
            </div>

            <div className="feature-card">
              <div className="feature-icon">🚚</div>
              <h3>Flexible Delivery</h3>
              <p>Get your orders delivered anywhere</p>
              <ul className="feature-list">
                <li>✓ Nationwide delivery</li>
                <li>✓ Track your shipment</li>
                <li>✓ Multiple courier options</li>
                <li>✓ Free delivery promotions</li>
              </ul>
            </div>

            <div className="feature-card">
              <div className="feature-icon">💬</div>
              <h3>Direct Messaging</h3>
              <p>Communicate with sellers instantly</p>
              <ul className="feature-list">
                <li>✓ Real-time chat</li>
                <li>✓ Share images</li>
                <li>✓ Negotiate prices</li>
                <li>✓ Order support</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Values Section */}
      <section className="values-section">
        <div className="container">
          <div className="section-header">
            <span className="section-badge">💎 Our Values</span>
            <h2>What We Stand For</h2>
          </div>

          <div className="values-grid">
            <div className="value-card">
              <div className="value-number">01</div>
              <h3>Integrity</h3>
              <p>Honest, transparent business practices that build trust with our community.</p>
            </div>
            <div className="value-card">
              <div className="value-number">02</div>
              <h3>Accessibility</h3>
              <p>Making e-commerce available to everyone through language and technology.</p>
            </div>
            <div className="value-card">
              <div className="value-number">03</div>
              <h3>Innovation</h3>
              <p>Continuously improving to provide the best shopping experience.</p>
            </div>
            <div className="value-card">
              <div className="value-number">04</div>
              <h3>Community</h3>
              <p>Supporting local businesses and fostering economic growth in Ethiopia.</p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="cta-section">
        <div className="cta-content">
          <h2>Ready to Start Shopping?</h2>
          <p>Join thousands of satisfied customers and sellers on BIDORA</p>
          <div className="cta-buttons">
            <Link to="/products" className="cta-btn primary">
              <span>Browse Products</span>
              <span className="btn-arrow">→</span>
            </Link>
            <Link to="/register" className="cta-btn secondary">
              <span>Become a Seller</span>
              <span className="btn-arrow">→</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Contact Info */}
      <section className="contact-section">
        <div className="container">
          <div className="contact-grid">
            <div className="contact-card">
              <div className="contact-icon">📧</div>
              <h3>Email Us</h3>
              <a href="mailto:support@bidora.com">support@bidora.com</a>
            </div>
            <div className="contact-card">
              <div className="contact-icon">📱</div>
              <h3>Call Us</h3>
              <a href="tel:+251911111111">+251 911 111 111</a>
            </div>
            <div className="contact-card">
              <div className="contact-icon">📍</div>
              <h3>Visit Us</h3>
              <p>Addis Ababa, Ethiopia</p>
            </div>
            <div className="contact-card">
              <div className="contact-icon">🕐</div>
              <h3>Business Hours</h3>
              <p>Mon-Sat: 8AM-6PM</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}

export default About
