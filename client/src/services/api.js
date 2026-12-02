import axios from 'axios'

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

const api = axios.create({ baseURL: `${BASE_URL}/api` })

api.interceptors.request.use(cfg => {
  const token = localStorage.getItem('lmp_token')
  if (token) cfg.headers.Authorization = `Bearer ${token}`
  return cfg
})

api.interceptors.response.use(
  res => res,
  err => {
    if (err.response?.status === 401) {
      localStorage.removeItem('lmp_token')
      window.location.href = '/login'
    }
    return Promise.reject(err)
  }
)

export const authAPI = {
  login:  (data) => api.post('/auth/login', data),
  me:     ()     => api.get('/auth/me'),
  logout: ()     => api.post('/auth/logout'),
}

export const uploadAPI = {
  uploadPO: (fd) => api.post('/upload/po', fd, { headers: { 'Content-Type': 'multipart/form-data' } }),
  uploadSO: (fd) => api.post('/upload/so', fd, { headers: { 'Content-Type': 'multipart/form-data' } }),
  history:  ()   => api.get('/upload/history'),
}

export const importAPI = {
  getPOs:            (params) => api.get('/import/pos', { params }),
  getPO:             (id)     => api.get(`/import/pos/${id}`),
  updateShipment:    (id, d)  => api.patch(`/import/pos/${id}/shipment`, d),
  uploadDoc:         (id, fd) => api.post(`/import/pos/${id}/documents`, fd, { headers: { 'Content-Type': 'multipart/form-data' } }),
  convertToClearance:(id)     => api.post(`/import/pos/${id}/convert`),
  getClearances:     ()       => api.get('/import/clearance'),
  getClearance:      (id)     => api.get(`/import/clearance/${id}`),
  updateActivity:    (cId, aId, d) => api.patch(`/import/clearance/${cId}/activity/${aId}`, d),
  completeClearance: (id)     => api.post(`/import/clearance/${id}/complete`),
}

export const exportAPI = {
  getSOs:          ()           => api.get('/export/sos'),
  getSO:           (id)         => api.get(`/export/sos/${id}`),
  initActivities:  (id)         => api.post(`/export/sos/${id}/init-activities`),
  updateActivity:  (sId, aId, d)=> api.patch(`/export/sos/${sId}/activity/${aId}`, d),
  uploadDoc:       (id, fd)     => api.post(`/export/sos/${id}/documents`, fd, { headers: { 'Content-Type': 'multipart/form-data' } }),
  completeSO:      (id)         => api.post(`/export/sos/${id}/complete`),
}

export const reportsAPI = {
  dashboardStats: () => api.get('/reports/dashboard/stats'),
  importReport:   () => api.get('/reports/import'),
  exportReport:   () => api.get('/reports/export'),
  costAllocation: () => api.get('/reports/cost-allocation'),
}

export const settingsAPI = {
  getTaxCodes:       ()       => api.get('/settings/tax-codes'),
  addTaxCode:        (d)      => api.post('/settings/tax-codes', d),
  updateTaxCode:     (id, d)  => api.patch(`/settings/tax-codes/${id}`, d),
  getPaymentAccounts:()       => api.get('/settings/payment-accounts'),
  addAccount:        (d)      => api.post('/settings/payment-accounts', d),
  updateAccount:     (id, d)  => api.patch(`/settings/payment-accounts/${id}`, d),
  getUsers:          ()       => api.get('/settings/users'),
  addUser:           (d)      => api.post('/settings/users', d),
  updateUserRole:    (id, r)  => api.patch(`/settings/users/${id}/role`, { role: r }),
}

export default api
