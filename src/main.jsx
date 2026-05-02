import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import ErrorBoundary from './components/ErrorBoundary'
import './index.css'

function isChunkLoadError(message) {
  if (!message) return false
  return message.includes('Failed to fetch dynamically imported module')
    || message.includes('Importing a module script failed')
    || message.includes('chunk')
}

window.addEventListener('error', (event) => {
  if (isChunkLoadError(event?.message)) {
    window.location.reload()
  }
})

window.addEventListener('unhandledrejection', (event) => {
  if (isChunkLoadError(event?.reason?.message)) {
    event.preventDefault()
    window.location.reload()
  }
})

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>
)
