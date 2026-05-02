import React, { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import './Navbar.css'

const navLinks = {
  ADMIN: [
    { to: '/dashboard', label: 'Dashboard' },
    { to: '/users', label: 'Users' },
    { to: '/startups', label: 'Startups' },
    { to: '/investments', label: 'Investments' },
    { to: '/notifications', label: 'Notifications' },
  ],
  FOUNDER: [
    { to: '/dashboard', label: 'Dashboard' },
    { to: '/startups', label: 'Startups' },
    { to: '/investments', label: 'Investments' },
    { to: '/teams', label: 'Teams' },
    { to: '/messages', label: 'Messages' },
    { to: '/notifications', label: 'Notifications' },
  ],
  INVESTOR: [
    { to: '/dashboard', label: 'Dashboard' },
    { to: '/startups', label: 'Startups' },
    { to: '/investments', label: 'Investments' },
    { to: '/messages', label: 'Messages' },
    { to: '/notifications', label: 'Notifications' },
  ],
  CO_FOUNDER: [
    { to: '/dashboard', label: 'Dashboard' },
    { to: '/startups', label: 'Startups' },
    { to: '/teams', label: 'Teams' },
    { to: '/messages', label: 'Messages' },
    { to: '/notifications', label: 'Notifications' },
  ],
}

export default function Navbar() {
  const { user, logout, getRole } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)

  const role = getRole()
  const links = navLinks[role] || []

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <nav className="navbar">
      <div className="navbar-brand">
        <Link to="/dashboard">
          <span className="brand-icon">FL</span>
          <span className="brand-name">FounderLink</span>
        </Link>
      </div>

      <button
        className="menu-toggle"
        type="button"
        aria-label="Toggle navigation menu"
        onClick={() => setMenuOpen((open) => !open)}
      >
        Menu
      </button>

      <div className={`navbar-links ${menuOpen ? 'open' : ''}`}>
        {links.map((link) => (
          <Link
            key={link.to}
            to={link.to}
            className={`nav-link ${location.pathname === link.to ? 'active' : ''}`}
            onClick={() => setMenuOpen(false)}
          >
            {link.label}
          </Link>
        ))}
      </div>

      <div className="navbar-user">
        <span className="user-info">
          <span className="user-name">{user?.name || user?.email}</span>
          <span className="badge badge-primary">{role}</span>
        </span>
        <button className="btn btn-outline btn-sm" onClick={handleLogout}>Logout</button>
      </div>
    </nav>
  )
}
