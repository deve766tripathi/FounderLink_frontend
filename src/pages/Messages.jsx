import React, { useEffect, useRef, useState } from 'react'
import { messageAPI } from '../api/services'
import { useAuth } from '../context/AuthContext'
import './Messages.css'

export default function Messages() {
  const { user } = useAuth()
  const myEmail = user?.email

  const [recipient, setRecipient] = useState('')
  const [inputRecipient, setInputRecipient] = useState('')
  const [messages, setMessages] = useState([])
  const [contacts, setContacts] = useState([])
  const [content, setContent] = useState('')

  const [loading, setLoading] = useState(false)
  const [sending, setSending] = useState(false)
  const [loadingContacts, setLoadingContacts] = useState(false)
  const [error, setError] = useState('')

  const bottomRef = useRef(null)

  const loadContacts = async () => {
    if (!myEmail) return
    setLoadingContacts(true)
    try {
      const res = await messageAPI.getContacts()
      setContacts(res.data?.data || [])
    } catch {
      setContacts([])
    } finally {
      setLoadingContacts(false)
    }
  }

  const loadConversation = async (email) => {
    if (!email) return
    setLoading(true)
    setError('')
    try {
      const res = await messageAPI.getConversation(email)
      setMessages(res.data?.data || [])
    } catch {
      setError('Failed to load conversation')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (myEmail) loadContacts()
  }, [myEmail])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const handleSearch = (e) => {
    e.preventDefault()
    const email = inputRecipient.trim()
    if (!email) return
    setRecipient(email)
    loadConversation(email)
  }

  const handleContactClick = (email) => {
    setRecipient(email)
    setInputRecipient(email)
    loadConversation(email)
  }

  const handleSend = async (e) => {
    e.preventDefault()
    if (!recipient || !content.trim()) return

    setSending(true)
    try {
      await messageAPI.send({ receiverEmail: recipient, content: content.trim() })
      setContent('')
      await loadConversation(recipient)
      await loadContacts()
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to send message')
    } finally {
      setSending(false)
    }
  }

  return (
    <div>
      <div className="page-header">
        <h1>Messages</h1>
        <p>Chat with founders, investors, and co-founders</p>
      </div>

      <div className="messages-layout">
        <div className="messages-sidebar card">
          <h3>Conversations</h3>

          {loadingContacts ? (
            <div style={{ textAlign: 'center', padding: '1rem' }}><div className="spinner" /></div>
          ) : contacts.length > 0 ? (
            <div className="contacts-list">
              {contacts.map((email) => (
                <div
                  key={email}
                  className={`contact-item ${recipient === email ? 'active' : ''}`}
                  onClick={() => handleContactClick(email)}
                >
                  <span className="chat-avatar">{email[0]?.toUpperCase()}</span>
                  <span className="contact-email">{email}</span>
                </div>
              ))}
            </div>
          ) : (
            <p style={{ textAlign: 'center', color: '#666', fontSize: '0.9rem', marginTop: '1rem' }}>
              No conversations yet
            </p>
          )}

          <div style={{ marginTop: '1.5rem', paddingTop: '1rem', borderTop: '1px solid #e0e0e0' }}>
            <h4 style={{ fontSize: '0.9rem', marginBottom: '0.5rem' }}>Start New Chat</h4>
            <form onSubmit={handleSearch}>
              <div className="form-group">
                <input
                  type="email"
                  placeholder="user@example.com"
                  value={inputRecipient}
                  onChange={(e) => setInputRecipient(e.target.value)}
                />
              </div>
              <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>Open Chat</button>
            </form>
          </div>
        </div>

        <div className="messages-main card">
          {!recipient ? (
            <div className="empty-state">
              <div className="icon">M</div>
              <p>Select a conversation or enter an email to start chatting</p>
            </div>
          ) : (
            <>
              <div className="chat-header">
                <span className="chat-avatar">{recipient[0]?.toUpperCase()}</span>
                <span>{recipient}</span>
              </div>

              {error && <div className="alert alert-error">{error}</div>}

              <div className="chat-messages">
                {loading ? (
                  <div className="loading-center"><div className="spinner" /></div>
                ) : messages.length === 0 ? (
                  <div className="empty-state"><p>No messages yet. Say hello.</p></div>
                ) : (
                  messages.map((message) => (
                    <div key={message.id} className={`message ${message.senderEmail === myEmail ? 'sent' : 'received'}`}>
                      <div className="message-bubble">{message.content}</div>
                      <div className="message-time">
                        {message.createdAt ? new Date(message.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                      </div>
                    </div>
                  ))
                )}
                <div ref={bottomRef} />
              </div>

              <form className="chat-input" onSubmit={handleSend}>
                <input
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Type a message..."
                  disabled={sending}
                />
                <button type="submit" className="btn btn-primary" disabled={sending || !content.trim()}>
                  {sending ? '...' : 'Send'}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
