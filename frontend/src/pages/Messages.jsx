import { useState, useEffect } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import authService from '../services/authService'
import messageService from '../services/messageService'
import Loader from '../components/Loader'

function Messages() {
  const isAuthenticated = authService.isAuthenticated()
  const [searchParams] = useSearchParams()
  const initialTo = searchParams.get('to') || ''
  const initialProduct = searchParams.get('product') || ''

  const [tab, setTab] = useState(initialTo ? 'compose' : 'inbox')
  const [inbox, setInbox] = useState([])
  const [sent, setSent] = useState([])
  const [contacts, setContacts] = useState([])
  const [conversation, setConversation] = useState([])
  const [activePartner, setActivePartner] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const [compose, setCompose] = useState({
    receiverId: initialTo,
    productId: initialProduct,
    subject: initialProduct ? `Question about product #${initialProduct}` : '',
    messageText: ''
  })
  const [replyText, setReplyText] = useState('')

  useEffect(() => {
    if (!isAuthenticated) {
      setLoading(false)
      return
    }
    loadMessages()
  }, [isAuthenticated])

  const loadMessages = async () => {
    try {
      setLoading(true)
      const [inRes, sentRes, conRes] = await Promise.all([
        messageService.getInbox(),
        messageService.getSent(),
        messageService.getContacts()
      ])
      setInbox(inRes.messages || [])
      setSent(sentRes.messages || [])
      setContacts(conRes.contacts || [])
      setError('')
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load messages.')
    } finally {
      setLoading(false)
    }
  }

  const openConversation = async (partner) => {
    try {
      setActivePartner(partner)
      const res = await messageService.getConversation(partner.UserID)
      setConversation(res.messages || [])
      setTab('conversation')
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load conversation.')
    }
  }

  const handleSend = async (e) => {
    e.preventDefault()
    try {
      setError('')
      await messageService.sendMessage({
        receiverId: Number(compose.receiverId),
        productId: compose.productId ? Number(compose.productId) : undefined,
        subject: compose.subject,
        messageText: compose.messageText
      })
      setNotice('✅ Message sent!')
      setCompose({ receiverId: '', productId: '', subject: '', messageText: '' })
      setTab('sent')
      await loadMessages()
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to send message.')
    }
  }

  const handleReply = async (e) => {
    e.preventDefault()
    if (!activePartner || !replyText.trim()) return
    try {
      setError('')
      await messageService.sendMessage({
        receiverId: activePartner.UserID,
        subject: 'Chat message',
        messageText: replyText.trim()
      })
      setReplyText('')
      await openConversation(activePartner)
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to send reply.')
    }
  }

  if (!isAuthenticated) {
    return (
      <div className="container" style={{ padding: '4rem 0', textAlign: 'center' }}>
        <div className="card" style={{ maxWidth: '500px', margin: '0 auto', padding: '3rem' }}>
          <h2>Sign In to View Messages</h2>
          <Link to="/login"><button style={{ marginTop: '1rem' }}>Sign In</button></Link>
        </div>
      </div>
    )
  }

  if (loading) return <Loader />

  return (
    <div className="container" style={{ padding: '2rem 0', minHeight: '75vh' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.5rem' }}>
        <h1 style={{ marginBottom: 0 }}>💬 Messages</h1>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button className={tab === 'inbox' ? '' : 'outline'} onClick={() => setTab('inbox')}>Inbox ({inbox.length})</button>
          <button className={tab === 'sent' ? '' : 'outline'} onClick={() => setTab('sent')}>Sent ({sent.length})</button>
          <button className={tab === 'compose' ? '' : 'outline'} onClick={() => setTab('compose')}>+ New Message</button>
        </div>
      </div>

      {notice && <div className="alert success" style={{ marginBottom: '1rem' }}>{notice}</div>}
      {error && <div className="alert error" style={{ marginBottom: '1rem' }}>{error}</div>}

      <div style={{ display: 'grid', gridTemplateColumns: '260px 1fr', gap: '1.5rem', alignItems: 'start' }}>
        <div className="card">
          <h3 style={{ marginBottom: '1rem' }}>Contacts</h3>
          {contacts.length === 0 ? (
            <p style={{ fontSize: '0.9rem' }}>No conversations yet.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {contacts.map((c) => (
                <button
                  key={c.UserID}
                  className={activePartner?.UserID === c.UserID && tab === 'conversation' ? '' : 'outline'}
                  style={{ justifyContent: 'flex-start', textAlign: 'left', padding: '0.6rem 0.85rem' }}
                  onClick={() => openConversation(c)}
                >
                  👤 {c.FullName}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          {tab === 'compose' && (
            <form onSubmit={handleSend} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <h3>Send New Message</h3>
              <div className="form-group">
                <label>Recipient User ID *</label>
                <input
                  type="number"
                  required
                  value={compose.receiverId}
                  onChange={(e) => setCompose({ ...compose, receiverId: e.target.value })}
                  placeholder="Seller or Buyer User ID"
                />
              </div>
              <div className="form-group">
                <label>Subject</label>
                <input
                  type="text"
                  value={compose.subject}
                  onChange={(e) => setCompose({ ...compose, subject: e.target.value })}
                  placeholder="Subject"
                />
              </div>
              <div className="form-group">
                <label>Message *</label>
                <textarea
                  rows="4"
                  required
                  value={compose.messageText}
                  onChange={(e) => setCompose({ ...compose, messageText: e.target.value })}
                  placeholder="Write your message..."
                />
              </div>
              <button type="submit">Send Message</button>
            </form>
          )}

          {tab === 'inbox' && (
            <div>
              <h3>Inbox</h3>
              {inbox.length === 0 ? (
                <p>No incoming messages.</p>
              ) : (
                inbox.map((m) => (
                  <div key={m.MessageID} style={{ padding: '1rem', borderBottom: '1px solid var(--gray-200)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
                      <strong>{m.SenderName} {!m.IsRead ? '🆕' : ''}</strong>
                      <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                        {new Date(m.CreatedAt).toLocaleString()}
                      </span>
                    </div>
                    {m.Subject && <div style={{ fontWeight: '600', marginBottom: '0.25rem' }}>{m.Subject}</div>}
                    <p style={{ marginBottom: '0.5rem' }}>{m.MessageText}</p>
                    <button
                      className="outline"
                      style={{ padding: '0.35rem 0.75rem', fontSize: '0.85rem' }}
                      onClick={() => openConversation({ UserID: m.SenderID, FullName: m.SenderName })}
                    >
                      Open Chat & Reply
                    </button>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'sent' && (
            <div>
              <h3>Sent Messages</h3>
              {sent.length === 0 ? (
                <p>No sent messages.</p>
              ) : (
                sent.map((m) => (
                  <div key={m.MessageID} style={{ padding: '1rem', borderBottom: '1px solid var(--gray-200)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
                      <strong>To: {m.ReceiverName}</strong>
                      <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                        {new Date(m.CreatedAt).toLocaleString()}
                      </span>
                    </div>
                    {m.Subject && <div style={{ fontWeight: '600' }}>{m.Subject}</div>}
                    <p style={{ marginBottom: 0 }}>{m.MessageText}</p>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'conversation' && activePartner && (
            <div>
              <h3 style={{ marginBottom: '1rem' }}>Conversation with {activePartner.FullName}</h3>
              <div style={{ maxHeight: '360px', overflowY: 'auto', marginBottom: '1rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {conversation.map((m) => (
                  <div key={m.MessageID} style={{ padding: '0.75rem', backgroundColor: 'var(--gray-50)', borderRadius: 'var(--radius-md)' }}>
                    <div style={{ fontSize: '0.85rem', fontWeight: '600' }}>{m.SenderName}</div>
                    <div>{m.MessageText}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                      {new Date(m.CreatedAt).toLocaleString()}
                    </div>
                  </div>
                ))}
              </div>
              <form onSubmit={handleReply} style={{ display: 'flex', gap: '0.75rem' }}>
                <input
                  type="text"
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Write a reply..."
                  required
                  style={{ flex: 1, padding: '0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--gray-300)' }}
                />
                <button type="submit">Send</button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default Messages
