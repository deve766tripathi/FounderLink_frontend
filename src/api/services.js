import api from './axios'

// Auth
export const authAPI = {
  login: (data) => api.post('/api/auth/login', data),
  register: (data) => api.post('/api/auth/register', data),
  me: () => api.get('/api/auth/me'),
  adminListUsers: () => api.get('/api/auth/admin/users'),
  adminCreateUser: (data) => api.post('/api/auth/admin/users', data),
}

// Startups
export const startupAPI = {
  getAll: () => api.get('/api/startup/all'),
  create: (data) => api.post('/api/startup/create', data),
}

// Users
export const userAPI = {
  getAll: () => api.get('/api/users'),
  getById: (id) => api.get(`/api/users/${id}`),
  create: (data) => api.post('/api/users', data),
}

// Investments
export const investmentAPI = {
  create: (data) => api.post('/api/investments', data),
  getByStartup: (id) => api.get(`/api/investments/startup/${id}`),
  myInvestments: () => api.get('/api/investments/me'),
  getAll: () => api.get('/api/investments/all'),
  updateStatus: (id, status) => api.patch(`/api/investments/${id}/status?status=${status}`),
}

// Teams
export const teamAPI = {
  invite: (data) => api.post('/api/teams/invite', data),
  join: (data) => api.post('/api/teams/join', data),
  getTeam: (startupId) => api.get(`/api/teams/startup/${startupId}`),
}

// Messages
export const messageAPI = {
  send: (data) => api.post('/api/messages', data),
  getConversation: (email) => api.get(`/api/messages/conversation/${email}`),
  getContacts: () => api.get('/api/messages/contacts'),
}

// Notifications
export const notificationAPI = {
  send: (data) => api.post('/api/notifications', data),
  myNotifications: () => api.get('/api/notifications/me'),
}
