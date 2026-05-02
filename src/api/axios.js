import axios from 'axios'
import { isTokenExpired } from '../utils/auth'

const BASE_URL = import.meta.env.VITE_API_URL || ''

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 15000,
})

function clearAuthAndRedirect() {
  localStorage.removeItem('token')
  localStorage.removeItem('user')
  window.dispatchEvent(new Event('auth:logout'))
  if (window.location.pathname !== '/login') {
    window.location.assign('/login')
  }
}

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token && !isTokenExpired(token)) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      const url = err.config?.url || ''
      if (!url.includes('/contacts')) {
        clearAuthAndRedirect()
      }
    }
    return Promise.reject(err)
  }
)

export default api
