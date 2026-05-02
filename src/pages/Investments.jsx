import React, { useEffect, useMemo, useState } from 'react'
import { investmentAPI, startupAPI } from '../api/services'
import { useAuth } from '../context/AuthContext'
import Modal from '../components/Modal'

const STATUS_BADGE_CLASS = {
  APPROVED: 'badge-success',
  REJECTED: 'badge-danger',
  PENDING: 'badge-warning',
}

const allowedStatus = new Set(['APPROVED', 'REJECTED'])

export default function Investments() {
  const { getRole, user } = useAuth()
  const role = getRole()
  const isFounder = role === 'FOUNDER'
  const isInvestor = role === 'INVESTOR'
  const isAdmin = role === 'ADMIN'
  const canInvest = isInvestor || isAdmin
  const currentUserEmail = (user?.email || '').trim().toLowerCase()

  const [investments, setInvestments] = useState([])
  const [startups, setStartups] = useState([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [showCreate, setShowCreate] = useState(false)
  const [selectedStartup, setSelectedStartup] = useState('')
  const [startupOwnerById, setStartupOwnerById] = useState({})
  const [form, setForm] = useState({ startupId: '', amount: '' })
  const [message, setMessage] = useState({ type: '', text: '' })

  const setSuccess = (text) => setMessage({ type: 'success', text })
  const setFailure = (text) => setMessage({ type: 'error', text })

  const load = async () => {
    setLoading(true)
    try {
      const startupResponse = await startupAPI.getAll()
      const allStartups = startupResponse.data?.data || []
      const owners = {}
      allStartups.forEach((startup) => {
        if (startup?.id != null) {
          owners[startup.id] = (startup?.createdBy || '').trim().toLowerCase()
        }
      })
      setStartupOwnerById(owners)

      if (isAdmin) {
        setStartups(allStartups)
        const invResponse = await investmentAPI.getAll()
        const data = invResponse.data?.data || []
        const merged = data.map((inv) => {
          const startup = allStartups.find((item) => item.id === inv.startupId)
          return { ...inv, startupName: startup?.name || `Startup #${inv.startupId}` }
        })
        setInvestments(merged)
      } else if (isFounder) {
        const ownedStartups = allStartups.filter(
          (startup) => (startup?.createdBy || '').trim().toLowerCase() === currentUserEmail
        )
        setStartups(ownedStartups)

        const founderInvestments = []
        await Promise.all(ownedStartups.map(async (startup) => {
          try {
            const invResponse = await investmentAPI.getByStartup(startup.id)
            const data = invResponse.data?.data || []
            founderInvestments.push(...data.map((inv) => ({ ...inv, startupName: startup.name })))
          } catch {
            // Keep resilient: one startup failing should not block entire list.
          }
        }))
        setInvestments(founderInvestments)
      } else {
        setStartups(allStartups)
        const invResponse = await investmentAPI.myInvestments()
        const data = invResponse.data?.data || []
        const merged = data.map((inv) => {
          const startup = allStartups.find((item) => item.id === inv.startupId)
          return { ...inv, startupName: startup?.name || `Startup #${inv.startupId}` }
        })
        setInvestments(merged)
      }
    } catch {
      setFailure('Failed to load investments')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [role])

  const handleCreate = async (e) => {
    e.preventDefault()
    const startupId = parseInt(form.startupId, 10)
    const amount = parseFloat(form.amount)

    if (!Number.isFinite(startupId)) {
      setFailure('Please select a startup')
      return
    }
    if (!Number.isFinite(amount) || amount < 100) {
      setFailure('Amount must be at least 100')
      return
    }

    setSubmitting(true)
    try {
      await investmentAPI.create({ startupId, amount })
      setSuccess('Investment submitted and pending founder approval')
      setShowCreate(false)
      setForm({ startupId: '', amount: '' })
      await load()
    } catch (err) {
      setFailure(err.response?.data?.message || 'Failed to submit investment')
    } finally {
      setSubmitting(false)
    }
  }

  const handleStatus = async (investmentId, status) => {
    if (!allowedStatus.has(status)) return

    try {
      await investmentAPI.updateStatus(investmentId, status)
      setSuccess(`Investment ${status.toLowerCase()}`)
      await load()
    } catch (err) {
      setFailure(err.response?.data?.message || 'Failed to update status')
    }
  }

  const filteredInvestments = selectedStartup
    ? investments.filter((item) => String(item.startupId) === selectedStartup)
    : investments

  const summary = useMemo(() => {
    const total = investments.reduce((sum, inv) => sum + (inv.amount || 0), 0)
    const approved = investments
      .filter((inv) => inv.status === 'APPROVED')
      .reduce((sum, inv) => sum + (inv.amount || 0), 0)
    const pending = investments.filter((inv) => inv.status === 'PENDING').length
    return { total, approved, pending, count: investments.length }
  }, [investments])

  if (loading) return <div className="loading-center"><div className="spinner" /></div>

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h1>{isAdmin ? 'All Investments' : isFounder ? 'Investment Requests' : 'My Investments'}</h1>
          <p>{isAdmin ? 'Every investment on the platform — investor, startup, amount and status' : isFounder ? 'Review and approve investor requests for your startups' : 'Track your portfolio across startups'}</p>
        </div>
        {canInvest && (
          <button className="btn btn-secondary" onClick={() => setShowCreate(true)}>New Investment</button>
        )}
      </div>

      {message.text && (
        <div className={`alert ${message.type === 'success' ? 'alert-success' : 'alert-error'}`} style={{ cursor: 'pointer' }} onClick={() => setMessage({ type: '', text: '' })}>
          {message.text}
          <span style={{ float: 'right' }}>x</span>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
        <div className="card" style={{ textAlign: 'center', padding: '1.25rem' }}>
          <div style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--primary)' }}>{summary.count}</div>
          <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>{isFounder ? 'Total Requests' : 'Total Investments'}</div>
        </div>
        <div className="card" style={{ textAlign: 'center', padding: '1.25rem' }}>
          <div style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--warning)' }}>{summary.pending}</div>
          <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Pending</div>
        </div>
        <div className="card" style={{ textAlign: 'center', padding: '1.25rem' }}>
          <div style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--secondary)' }}>₹{summary.approved.toLocaleString('en-IN')}</div>
          <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Approved Amount</div>
        </div>
        <div className="card" style={{ textAlign: 'center', padding: '1.25rem' }}>
          <div style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--text)' }}>₹{summary.total.toLocaleString('en-IN')}</div>
          <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Total Amount</div>
        </div>
      </div>

      {(isFounder || isAdmin) && startups.length > 0 && (
        <div style={{ marginBottom: '1rem', maxWidth: 300 }}>
          <select value={selectedStartup} onChange={(e) => setSelectedStartup(e.target.value)}>
            <option value="">All Startups</option>
            {startups.map((startup) => <option key={startup.id} value={startup.id}>{startup.name}</option>)}
          </select>
        </div>
      )}

      {filteredInvestments.length === 0 ? (
        <div className="empty-state card">
          <div className="icon">I</div>
          <p>{isFounder ? 'No investment requests yet' : 'No investments yet. Browse startups to invest.'}</p>
        </div>
      ) : (
        <div className="grid-2">
          {filteredInvestments.map((inv) => (
            <div key={inv.id} className="card" style={{ padding: '1.25rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem', marginBottom: '0.75rem' }}>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontWeight: 600, overflowWrap: 'anywhere' }}>{inv.startupName}</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', overflowWrap: 'anywhere', wordBreak: 'break-word' }}>{inv.investorEmail}</div>
                </div>
                <span className={`badge ${STATUS_BADGE_CLASS[inv.status] || 'badge-warning'}`} style={{ flexShrink: 0 }}>{inv.status || 'PENDING'}</span>
              </div>

              <div style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--secondary)', marginBottom: '0.75rem' }}>
                ₹{inv.amount?.toLocaleString('en-IN')}
              </div>

              {isFounder && inv.status === 'PENDING' && (
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button
                    className="btn btn-secondary"
                    style={{ flex: 1 }}
                    onClick={() => handleStatus(inv.id, 'APPROVED')}
                  >
                    Approve
                  </button>
                  <button
                    className="btn btn-danger"
                    style={{ flex: 1 }}
                    onClick={() => handleStatus(inv.id, 'REJECTED')}
                  >
                    Reject
                  </button>
                </div>
              )}

              {isFounder && inv.status !== 'PENDING' && (
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  {inv.status === 'APPROVED' ? 'You approved this investment' : 'You rejected this investment'}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <Modal open={showCreate} onClose={() => setShowCreate(false)} title="New Investment">
        <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
          Your investment will be submitted as <strong>PENDING</strong> and must be approved by the startup founder.
        </p>
        <form onSubmit={handleCreate}>
          <div className="form-group">
            <label>Startup</label>
            <select value={form.startupId} onChange={(e) => setForm({ ...form, startupId: e.target.value })} required>
              <option value="">Select a startup</option>
              {startups.map((startup) => <option key={startup.id} value={startup.id}>{startup.name}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label>Amount (₹)</label>
            <input type="number" min="100" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} required placeholder="1000" />
          </div>
          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
            <button type="button" className="btn btn-outline" onClick={() => setShowCreate(false)}>Cancel</button>
            <button type="submit" className="btn btn-secondary" disabled={submitting}>{submitting ? 'Submitting...' : 'Submit Investment'}</button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
