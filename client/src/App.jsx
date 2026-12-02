import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import Layout from './components/Layout'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Upload from './pages/Upload'
import ImportPOList from './pages/import/ImportPOList'
import ImportPODetail from './pages/import/ImportPODetail'
import ImportClearanceList from './pages/import/ImportClearanceList'
import ImportClearanceDetail from './pages/import/ImportClearanceDetail'
import ExportSOList from './pages/export/ExportSOList'
import ExportSODetail from './pages/export/ExportSODetail'
import ExportActivities from './pages/export/ExportActivities'
import Reports from './pages/Reports'
import Settings from './pages/Settings'

function PrivateRoute({ children }) {
  const { user, loading } = useAuth()
  if (loading) return <div className="spinner" />
  return user ? children : <Navigate to="/login" />
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/" element={<PrivateRoute><Layout /></PrivateRoute>}>
            <Route index element={<Navigate to="/dashboard" />} />
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="upload" element={<Upload />} />
            <Route path="import" element={<ImportPOList />} />
            <Route path="import/:id" element={<ImportPODetail />} />
            <Route path="import/clearance" element={<ImportClearanceList />} />
            <Route path="import/clearance/:id" element={<ImportClearanceDetail />} />
            <Route path="export" element={<ExportSOList />} />
            <Route path="export/:id" element={<ExportSODetail />} />
            <Route path="export/:id/activities" element={<ExportActivities />} />
            <Route path="reports" element={<Reports />} />
            <Route path="settings" element={<Settings />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
