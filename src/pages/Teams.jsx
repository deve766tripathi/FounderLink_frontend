import React, { useEffect, useState } from 'react'
import { startupAPI, teamAPI } from '../api/services'
import { useAuth } from '../context/AuthContext'
import Modal from '../components/Modal'

export default function Teams() {
  const { getRole } = useAuth()
  const role = getRole()

  const [startups, setStartups] = useState([])
  const [teams, setTeams] = useState({})
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [message, setMessage] = useState({ type: '', text: '' })

  const [showInvite, setShowInvite] = useState(false)
  const [showJoin, setShowJoin] = useState(false)
  const [inviteForm, setInviteForm] = useState({ startupId: '', userEmail: '', role: '' })
  const [joinForm, setJoinForm] = useState({ startupId: '', role: '' })

  const setSuccess = (text) => setMessage({ type: 'success', text })
  const setFailure = (text) => setMessage({ type: 'error', text })

  const load = async () => {
    try {
      const res = await startupAPI.getAll()
      const list = res.data?.data || []
      setStartups(list)

      const teamData = {}
      await Promise.all(list.map(async (startup) => {
        try {
          const teamRes = await teamAPI.getTeam(startup.id)
          teamData[startup.id] = teamRes.data?.data || []
        } catch {
          teamData[startup.id] = []
        }
      }))

      setTeams(teamData)
    } catch {
      setFailure('Failed to load team data')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const handleInvite = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      await teamAPI.invite({
        startupId: parseInt(inviteForm.startupId, 10),
        userEmail: inviteForm.userEmail.trim(),
        role: inviteForm.role.trim(),
      })
      setSuccess('Invitation sent')
      setShowInvite(false)
      setInviteForm({ startupId: '', userEmail: '', role: '' })
      await load()
    } catch (err) {
      setFailure(err.response?.data?.message || 'Failed to send invitation')
    } finally {
      setSubmitting(false)
    }
  }

  const handleJoin = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      await teamAPI.join({
        startupId: parseInt(joinForm.startupId, 10),
        role: joinForm.role.trim() || 'CO_FOUNDER',
      })
      setSuccess('Joined team')
      setShowJoin(false)
      setJoinForm({ startupId: '', role: '' })
      await load()
    } catch (err) {
      setFailure(err.response?.data?.message || 'Failed to join team')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) return <div className="loading-center"><div className="spinner" /></div>

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h1>Teams</h1>
          <p>Manage startup teams and members</p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          {role === 'FOUNDER' && (
            <button className="btn btn-primary" onClick={() => setShowInvite(true)}>Invite Member</button>
          )}
          {role === 'CO_FOUNDER' && (
            <button className="btn btn-primary" onClick={() => setShowJoin(true)}>Join Team</button>
          )}
        </div>
      </div>

      {message.text && <div className={`alert ${message.type === 'success' ? 'alert-success' : 'alert-error'}`}>{message.text}</div>}

      {startups.map((startup) => {
        const members = teams[startup.id] || []
        if (members.length === 0) return null

        return (
          <div key={startup.id} className="card" style={{ marginBottom: '1rem', padding: '1.25rem' }}>
            <h3 style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
              {startup.name}
              <span className="badge badge-primary">{members.length} members</span>
            </h3>
            <div className="grid-3">
              {members.map((member) => (
                <div key={member.id} style={{ background: 'var(--bg)', borderRadius: '8px', padding: '0.75rem', minWidth: 0, overflow: 'hidden' }}>
                  <div style={{ fontWeight: 600, fontSize: '0.9rem', overflowWrap: 'anywhere', wordBreak: 'break-word' }}>{member.userEmail}</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                    <span className="badge badge-primary">{member.role}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )
      })}

      {startups.every((startup) => (teams[startup.id] || []).length === 0) && (
        <div className="empty-state card">
          <div className="icon">T</div>
          <p>No team members yet</p>
        </div>
      )}

      <Modal open={showInvite} onClose={() => setShowInvite(false)} title="Invite Team Member">
        <form onSubmit={handleInvite}>
          <div className="form-group">
            <label>Startup</label>
            <select value={inviteForm.startupId} onChange={(e) => setInviteForm({ ...inviteForm, startupId: e.target.value })} required>
              <option value="">Select startup</option>
              {startups.map((startup) => <option key={startup.id} value={startup.id}>{startup.name}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label>Member Email</label>
            <input type="email" value={inviteForm.userEmail} onChange={(e) => setInviteForm({ ...inviteForm, userEmail: e.target.value })} required placeholder="member@example.com" />
          </div>
          <div className="form-group">
            <label>Role</label>
            <input value={inviteForm.role} onChange={(e) => setInviteForm({ ...inviteForm, role: e.target.value })} required placeholder="CTO, CPO, Product Lead" />
          </div>
          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
            <button type="button" className="btn btn-outline" onClick={() => setShowInvite(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Sending...' : 'Send Invite'}</button>
          </div>
        </form>
      </Modal>

      <Modal open={showJoin} onClose={() => setShowJoin(false)} title="Join a Team">
        <form onSubmit={handleJoin}>
          <div className="form-group">
            <label>Startup</label>
            <select value={joinForm.startupId} onChange={(e) => setJoinForm({ ...joinForm, startupId: e.target.value })} required>
              <option value="">Select startup</option>
              {startups.map((startup) => <option key={startup.id} value={startup.id}>{startup.name}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label>Your Role</label>
            <input value={joinForm.role} onChange={(e) => setJoinForm({ ...joinForm, role: e.target.value })} placeholder="CTO, CPO, Product Lead" />
          </div>
          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
            <button type="button" className="btn btn-outline" onClick={() => setShowJoin(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Joining...' : 'Join'}</button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
