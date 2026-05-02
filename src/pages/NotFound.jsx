import React from 'react'
import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <div className="empty-state card">
      <div className="icon">404</div>
      <h2>Page not found</h2>
      <p>The page you requested does not exist.</p>
      <div style={{ marginTop: '1rem' }}>
        <Link className="btn btn-primary" to="/dashboard">Go to Dashboard</Link>
      </div>
    </div>
  )
}
