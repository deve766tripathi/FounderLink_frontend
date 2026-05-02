import React, { useEffect, useState } from 'react'
import { notificationAPI } from '../api/services'
import { useAuth } from '../context/AuthContext'
import Modal from '../components/Modal'

const TYPE_COLORS = { INVESTMENT: 'badge-success', TEAM: 'badge-primary', STARTUP: 'badge-warning' }

export default function Notifications() {
  const { getRole } = useAuth()
  const role = getRole()

  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(true)
  const [showSend, setShowSend] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [message, setMessage] = useState({ type: '', text: '' })
  const [form, setForm] = useState({ userEmail: '', message: '', type: 'STARTUP' })

  const setSuccess = (text) => setMessage({ type: 'success', text })
  const setFailure = (text) => setMessage({ type: 'error', text })

  const load = async () => {
    try {
      const res = await notificationAPI.myNotifications()
      setNotifications(res.data?.data || [])
    } catch {
      setFailure('Failed to load notifications')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const handleSend = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      await notificationAPI.send({
        userEmail: form.userEmail.trim(),
        message: form.message.trim(),
        type: form.type,
      })
      setSuccess('Notification sent')
      setShowSend(false)
      setForm({ userEmail: '', message: '', type: 'STARTUP' })
      await load()
    } catch (err) {
      setFailure(err.response?.data?.message || 'Failed to send notification')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) return <div className="loading-center"><div className="spinner" /></div>

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h1>Notifications</h1>
          <p>Stay updated with the latest activity</p>
        </div>
        {(role === 'ADMIN' || role === 'FOUNDER') && (
          <button className="btn btn-primary" onClick={() => setShowSend(true)}>Send Notification</button>
        )}
      </div>

      {message.text && <div className={`alert ${message.type === 'success' ? 'alert-success' : 'alert-error'}`}>{message.text}</div>}

      {notifications.length === 0 ? (
        <div className="empty-state card">
          <div className="icon">N</div>
          <p>No notifications yet</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {notifications.map((notification) => (
            <div key={notification.id} className="card" style={{ padding: '1rem 1.25rem', display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
              <div style={{ fontSize: '1.5rem' }}>
                {notification.type === 'INVESTMENT' ? 'I' : notification.type === 'TEAM' ? 'T' : 'S'}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '4px' }}>
                  <span className={`badge ${TYPE_COLORS[notification.type] || 'badge-primary'}`}>{notification.type}</span>
                  <small style={{ color: 'var(--text-muted)' }}>
                    {notification.createdAt ? new Date(notification.createdAt).toLocaleString() : ''}
                  </small>
                </div>
                <p style={{ fontSize: '0.9rem' }}>{notification.message}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={showSend} onClose={() => setShowSend(false)} title="Send Notification">
        <form onSubmit={handleSend}>
          <div className="form-group">
            <label>Recipient Email</label>
            <input type="email" value={form.userEmail} onChange={(e) => setForm({ ...form, userEmail: e.target.value })} required placeholder="user@example.com" />
          </div>
          <div className="form-group">
            <label>Message</label>
            <textarea rows={3} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} required placeholder="Notification message..." />
          </div>
          <div className="form-group">
            <label>Type</label>
            <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              <option value="STARTUP">STARTUP</option>
              <option value="INVESTMENT">INVESTMENT</option>
              <option value="TEAM">TEAM</option>
            </select>
          </div>
          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
            <button type="button" className="btn btn-outline" onClick={() => setShowSend(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Sending...' : 'Send'}</button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
