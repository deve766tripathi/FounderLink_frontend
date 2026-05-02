import React, { useEffect, useState } from 'react'
import { authAPI } from '../api/services'
import Modal from '../components/Modal'

const ROLE_OPTIONS = ['FOUNDER', 'INVESTOR', 'CO_FOUNDER']
const ROLE_DISPLAY_ORDER = ['FOUNDER', 'INVESTOR', 'CO_FOUNDER', 'ADMIN']

const ROLE_BADGE_CLASS = {
  ADMIN: 'badge-danger',
  FOUNDER: 'badge-primary',
  INVESTOR: 'badge-success',
  CO_FOUNDER: 'badge-warning',
}

export default function Users() {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [showCreate, setShowCreate] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [message, setMessage] = useState({ type: '', text: '' })
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'FOUNDER' })

  const setSuccess = (text) => setMessage({ type: 'success', text })
  const setFailure = (text) => setMessage({ type: 'error', text })

  const load = async () => {
    try {
      const res = await authAPI.adminListUsers()
      setUsers(Array.isArray(res.data) ? res.data : [])
    } catch {
      setFailure('Failed to load users')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const extractApiError = (err, fallback) => {
    const data = err?.response?.data
    if (!data) return fallback
    if (typeof data === 'string') return data
    if (data.message) return data.message
    return fallback
  }

  const handleCreate = async (e) => {
    e.preventDefault()
    const name = form.name.trim()
    const email = form.email.trim()
    const password = form.password
    const role = form.role

    if (!name) { setFailure('Name is required'); return }
    if (!email) { setFailure('Email is required'); return }
    if (!password || password.length < 8) { setFailure('Password must be at least 8 characters'); return }
    if (!ROLE_OPTIONS.includes(role)) { setFailure('Pick a valid role'); return }

    setSubmitting(true)
    try {
      await authAPI.adminCreateUser({ name, email, password, role })
      setSuccess(`User created. They can now log in as ${role}.`)
      setShowCreate(false)
      setForm({ name: '', email: '', password: '', role: 'FOUNDER' })
      await load()
    } catch (err) {
      setFailure(extractApiError(err, 'Failed to create user'))
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) return <div className="loading-center"><div className="spinner" /></div>

  const totals = users.reduce((acc, u) => {
    const r = u.role || 'UNKNOWN'
    acc[r] = (acc[r] || 0) + 1
    return acc
  }, {})

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h1>Users</h1>
          <p>All registered users on FounderLink ({users.length} total)</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>Create User</button>
      </div>

      {message.text && (
        <div className={`alert ${message.type === 'success' ? 'alert-success' : 'alert-error'}`} style={{ cursor: 'pointer' }} onClick={() => setMessage({ type: '', text: '' })}>
          {message.text}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
        {ROLE_DISPLAY_ORDER.map((r) => (
          <div key={r} className="card" style={{ textAlign: 'center', padding: '1rem' }}>
            <div style={{ fontSize: '1.5rem', fontWeight: 700 }}>{totals[r] || 0}</div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{r}</div>
          </div>
        ))}
      </div>

      {users.length === 0 ? (
        <div className="empty-state card">
          <div className="icon">U</div>
          <p>No users yet</p>
        </div>
      ) : (
        <div className="grid-3">
          {users.map((user) => (
            <div key={user.id} className="card" style={{ padding: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '0.75rem' }}>
                <div style={{
                  width: 44,
                  height: 44,
                  borderRadius: '50%',
                  background: 'var(--primary)',
                  color: 'white',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 700,
                  fontSize: '1.1rem',
                  flexShrink: 0,
                }}
                >
                  {user.name?.[0]?.toUpperCase() || '?'}
                </div>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontWeight: 600, overflowWrap: 'anywhere' }}>{user.name}</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', overflowWrap: 'anywhere', wordBreak: 'break-word' }}>{user.email}</div>
                </div>
              </div>
              <span className={`badge ${ROLE_BADGE_CLASS[user.role] || 'badge-primary'}`}>{user.role}</span>
            </div>
          ))}
        </div>
      )}

      <Modal open={showCreate} onClose={() => setShowCreate(false)} title="Create User">
        <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
          The user will be able to log in with the email and password you set here.
        </p>
        <form onSubmit={handleCreate}>
          <div className="form-group">
            <label>Name</label>
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required placeholder="Full Name" />
          </div>
          <div className="form-group">
            <label>Email</label>
            <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required placeholder="user@example.com" />
          </div>
          <div className="form-group">
            <label>Password</label>
            <input type="password" minLength={8} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required placeholder="min 8 characters" />
          </div>
          <div className="form-group">
            <label>Role</label>
            <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} required>
              {ROLE_OPTIONS.map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
          </div>
          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
            <button type="button" className="btn btn-outline" onClick={() => setShowCreate(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Creating...' : 'Create'}</button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
