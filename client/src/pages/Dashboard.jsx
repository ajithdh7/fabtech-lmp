import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { reportsAPI, importAPI, exportAPI } from '../services/api'

export default function Dashboard() {
  const [stats, setStats] = useState(null)
  const [recentPOs, setRecentPOs] = useState([])
  const [recentSOs, setRecentSOs] = useState([])
  const [loading, setLoading] = useState(true)
  const navigate = useNavigate()

  useEffect(() => {
    Promise.all([
      reportsAPI.dashboardStats(),
      importAPI.getPOs({ limit: 5 }),
      exportAPI.getSOs(),
    ]).then(([s, p, so]) => {
      setStats(s.data)
      setRecentPOs(p.data.slice(0, 4))
      setRecentSOs(so.data.slice(0, 3))
    }).finally(() => setLoading(false))
  }, [])

  if (loading) return <><div className="topbar"><h2>Dashboard</h2></div><div className="page-content"><div className="spinner" /></div></>

  const shipBadge = s => ({ 'Pending':'badge-neutral','In Transit':'badge-primary','Arrived':'badge-success' }[s] || 'badge-neutral')
  const clearBadge = s => ({ 'Not Started':'badge-neutral','In Progress':'badge-warning','Cleared':'badge-success' }[s] || 'badge-neutral')
  const daysBadge = d => d <= 3 ? 'badge-danger' : d <= 7 ? 'badge-warning' : 'badge-success'

  return (
    <>
      <div className="topbar"><h2>Dashboard</h2></div>
      <div className="page-content">
        <div className="kpi-grid">
          <div className="kpi"><div className="kpi-label">Active import POs</div><div className="kpi-val">{stats?.active_import_pos ?? '—'}</div><div className="kpi-sub">Pending or in transit</div></div>
          <div className="kpi"><div className="kpi-label">Clearances in progress</div><div className="kpi-val">{stats?.clearances_in_progress ?? '—'}</div><div className="kpi-sub">Awaiting completion</div></div>
          <div className="kpi"><div className="kpi-label">Active export SOs</div><div className="kpi-val">{stats?.active_export_sos ?? '—'}</div><div className="kpi-sub">Pending or in progress</div></div>
          <div className="kpi"><div className="kpi-label">Total costs (this month)</div><div className="kpi-val">AED {(stats?.total_costs_month || 0).toLocaleString()}</div><div className="kpi-sub">Clearance & export</div></div>
        </div>

        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:16}}>
          <div className="card">
            <div className="card-header">
              <div className="card-title">Recent import POs</div>
              <button className="btn btn-sm" onClick={()=>navigate('/import')}>View all</button>
            </div>
            <table>
              <thead><tr><th>PO</th><th>Vendor</th><th>Shipment</th><th>Clearance</th></tr></thead>
              <tbody>
                {recentPOs.map(p => (
                  <tr key={p.id} className="clickable" onClick={()=>navigate(`/import/${p.id}`)}>
                    <td style={{color:'var(--primary)',fontWeight:500}}>{p.po_number}</td>
                    <td>{p.vendor}</td>
                    <td><span className={`badge ${shipBadge(p.shipment_status)}`}>{p.shipment_status}</span></td>
                    <td><span className={`badge ${clearBadge(p.clearance_status)}`}>{p.clearance_status}</span></td>
                  </tr>
                ))}
                {!recentPOs.length && <tr><td colSpan={4} style={{textAlign:'center',color:'var(--text-muted)',padding:20}}>No POs yet — upload a file to get started</td></tr>}
              </tbody>
            </table>
          </div>

          <div className="card">
            <div className="card-header">
              <div className="card-title">Export deadlines</div>
              <button className="btn btn-sm" onClick={()=>navigate('/export')}>View all</button>
            </div>
            <table>
              <thead><tr><th>SO</th><th>Customer</th><th>Days left</th><th>Status</th></tr></thead>
              <tbody>
                {recentSOs.map(s => (
                  <tr key={s.id} className="clickable" onClick={()=>navigate(`/export/${s.id}`)}>
                    <td style={{color:'var(--primary)',fontWeight:500}}>{s.so_number}</td>
                    <td>{s.customer}</td>
                    <td><span className={`badge ${daysBadge(s.days_left||0)}`}>{s.days_left ?? '—'}d</span></td>
                    <td><span className={`badge ${s.doc_status==='Completed'?'badge-success':s.doc_status==='In Progress'?'badge-warning':'badge-neutral'}`}>{s.doc_status}</span></td>
                  </tr>
                ))}
                {!recentSOs.length && <tr><td colSpan={4} style={{textAlign:'center',color:'var(--text-muted)',padding:20}}>No SOs yet</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  )
}
