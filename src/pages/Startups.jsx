import React, { useEffect, useState } from 'react'
import { investmentAPI, startupAPI, teamAPI } from '../api/services'
import { useAuth } from '../context/AuthContext'
import Modal from '../components/Modal'
import './Startups.css'

export default function Startups() {
  const { getRole } = useAuth()
  const role = getRole()
  const [startups, setStartups] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState({ type: '', text: '' })

  const [showCreate, setShowCreate] = useState(false)
  const [showInvest, setShowInvest] = useState(null)
  const [showJoin, setShowJoin] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  const [form, setForm] = useState({ name: '', description: '', domain: '', fundingGoal: '' })
  const [investForm, setInvestForm] = useState({ amount: '' })
  const [joinForm, setJoinForm] = useState({ role: '' })

  const setSuccess = (text) => setMessage({ type: 'success', text })
  const setFailure = (text) => setMessage({ type: 'error', text })

  const extractApiError = (err, fallback) => {
    const data = err?.response?.data
    if (!data) return fallback
    if (typeof data === 'string') return data
    if (data.message) return data.message
    if (typeof data === 'object') {
      const fieldMsgs = Object.entries(data)
        .filter(([k, v]) => typeof v === 'string' && !['status', 'timestamp', 'error', 'path'].includes(k))
        .map(([, v]) => v)
      if (fieldMsgs.length) return fieldMsgs.join('; ')
    }
    return fallback
  }

  const load = async () => {
    try {
      const res = await startupAPI.getAll()
      setStartups(res.data?.data || [])
      setError('')
    } catch {
      setError('Failed to load startups')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const handleCreate = async (e) => {
    e.preventDefault()
    const name = form.name.trim()
    const description = form.description.trim()
    const domain = form.domain.trim()
    const fundingGoal = parseFloat(form.fundingGoal)

    if (!name) { setFailure('Startup name is required'); return }
    if (description.length < 10) { setFailure('Description must be at least 10 characters'); return }
    if (!domain) { setFailure('Domain is required'); return }
    if (!Number.isFinite(fundingGoal) || fundingGoal < 1000) {
      setFailure('Funding goal must be at least 1000')
      return
    }

    setSubmitting(true)
    try {
      await startupAPI.create({ name, description, domain, fundingGoal })
      setSuccess('Startup created')
      setShowCreate(false)
      setForm({ name: '', description: '', domain: '', fundingGoal: '' })
      await load()
    } catch (err) {
      setFailure(extractApiError(err, 'Failed to create startup'))
    } finally {
      setSubmitting(false)
    }
  }

  const handleInvest = async (e) => {
    e.preventDefault()
    const amount = parseFloat(investForm.amount)
    if (!Number.isFinite(amount) || amount < 100) {
      setFailure('Investment amount must be at least 100')
      return
    }

    setSubmitting(true)
    try {
      await investmentAPI.create({ startupId: showInvest.id, amount })
      setSuccess('Investment submitted for founder approval')
      setShowInvest(null)
      setInvestForm({ amount: '' })
    } catch (err) {
      setFailure(extractApiError(err, 'Investment failed'))
    } finally {
      setSubmitting(false)
    }
  }

  const handleJoin = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      await teamAPI.join({
        startupId: showJoin.id,
        role: joinForm.role.trim() || 'CO_FOUNDER',
      })
      setSuccess('Joined startup team')
      setShowJoin(null)
      setJoinForm({ role: '' })
      await load()
    } catch (err) {
      setFailure(extractApiError(err, 'Failed to join startup team'))
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) return <div className="loading-center"><div className="spinner" /></div>

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h1>Startups</h1>
          <p>Discover and connect with innovative startups</p>
        </div>
        {role === 'FOUNDER' && (
          <button className="btn btn-primary" onClick={() => setShowCreate(true)}>Create Startup</button>
        )}
      </div>

      {message.text && <div className={`alert ${message.type === 'success' ? 'alert-success' : 'alert-error'}`}>{message.text}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      {startups.length === 0 ? (
        <div className="empty-state card">
          <div className="icon">S</div>
          <p>No startups found. Be the first to create one.</p>
        </div>
      ) : (
        <div className="grid-2">
          {startups.map((s) => (
            <div key={s.id} className="startup-card card">
              <div className="startup-card-header">
                <h3>{s.name}</h3>
                <span className="badge badge-primary">{s.domain}</span>
              </div>
              <p className="startup-card-desc">{s.description}</p>
              <div className="startup-card-meta">
                <span>Goal: <strong>₹{s.fundingGoal?.toLocaleString('en-IN')}</strong></span>
                <span>By {s.createdBy}</span>
              </div>
              <div className="startup-card-actions">
                {(role === 'INVESTOR' || role === 'ADMIN') && (
                  <button className="btn btn-secondary" onClick={() => setShowInvest(s)}>
                    Invest
                  </button>
                )}
                {role === 'CO_FOUNDER' && (
                  <button className="btn btn-primary" onClick={() => setShowJoin(s)}>
                    Join
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={showCreate} onClose={() => setShowCreate(false)} title="Create Startup">
        <form onSubmit={handleCreate}>
          <div className="form-group">
            <label>Startup Name</label>
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required placeholder="My Startup" />
          </div>
          <div className="form-group">
            <label>Description</label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              required
              minLength={10}
              placeholder="Describe your startup (min 10 chars)"
            />
            <small style={{ color: 'var(--text-muted)' }}>{form.description.trim().length}/10 minimum</small>
          </div>
          <div className="form-group">
            <label>Domain</label>
            <input value={form.domain} onChange={(e) => setForm({ ...form, domain: e.target.value })} required placeholder="FinTech, HealthTech" />
          </div>
          <div className="form-group">
            <label>Funding Goal (₹)</label>
            <input type="number" min="1000" value={form.fundingGoal} onChange={(e) => setForm({ ...form, fundingGoal: e.target.value })} required placeholder="50000" />
          </div>
          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
            <button type="button" className="btn btn-outline" onClick={() => setShowCreate(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Creating...' : 'Create'}</button>
          </div>
        </form>
      </Modal>

      <Modal open={!!showInvest} onClose={() => setShowInvest(null)} title={`Invest in ${showInvest?.name}`}>
        <form onSubmit={handleInvest}>
          <div className="form-group">
            <label>Investment Amount (₹)</label>
            <input type="number" min="100" value={investForm.amount} onChange={(e) => setInvestForm({ amount: e.target.value })} required placeholder="1000" />
          </div>
          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
            <button type="button" className="btn btn-outline" onClick={() => setShowInvest(null)}>Cancel</button>
            <button type="submit" className="btn btn-secondary" disabled={submitting}>{submitting ? 'Submitting...' : 'Submit'}</button>
          </div>
        </form>
      </Modal>

      <Modal open={!!showJoin} onClose={() => setShowJoin(null)} title={`Join ${showJoin?.name}`}>
        <form onSubmit={handleJoin}>
          <div className="form-group">
            <label>Your Role</label>
            <input value={joinForm.role} onChange={(e) => setJoinForm({ role: e.target.value })} placeholder="CTO, CPO, Product Lead" />
          </div>
          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
            <button type="button" className="btn btn-outline" onClick={() => setShowJoin(null)}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Joining...' : 'Join'}</button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
