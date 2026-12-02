import { useState, useEffect } from 'react'
import { reportsAPI } from '../services/api'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts'

const COLORS = ['#2563eb','#16a34a','#d97706','#dc2626','#7c3aed','#0891b2']

export default function Reports() {
  const [costData, setCostData] = useState([])
  const [importData, setImportData] = useState([])
  const [exportData, setExportData] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([reportsAPI.costAllocation(), reportsAPI.importReport(), reportsAPI.exportReport()])
      .then(([c,i,e])=>{ setCostData(c.data); setImportData(i.data); setExportData(e.data) })
      .finally(()=>setLoading(false))
  }, [])

  const totalImportCost = importData.reduce((s,r)=>s+parseFloat(r.total_cost||0),0)
  const totalExportCost = exportData.reduce((s,r)=>s+parseFloat(r.total_cost||0),0)

  return (
    <>
      <div className="topbar">
        <h2>Reports</h2>
        <div className="topbar-actions">
          <button className="btn btn-sm">↓ Export CSV</button>
        </div>
      </div>
      <div className="page-content">
        {loading ? <div className="spinner"/> : (
          <>
            <div className="kpi-grid">
              <div className="kpi"><div className="kpi-label">Total import costs</div><div className="kpi-val">AED {totalImportCost.toLocaleString()}</div></div>
              <div className="kpi"><div className="kpi-label">Total export costs</div><div className="kpi-val">AED {totalExportCost.toLocaleString()}</div></div>
              <div className="kpi"><div className="kpi-label">Import records</div><div className="kpi-val">{importData.length}</div></div>
              <div className="kpi"><div className="kpi-label">Export records</div><div className="kpi-val">{exportData.length}</div></div>
            </div>

            {costData.length > 0 && (
              <div className="card">
                <div className="card-title" style={{marginBottom:16}}>Cost by project code</div>
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={costData}>
                    <XAxis dataKey="project_code" tick={{fontSize:11}} />
                    <YAxis tick={{fontSize:11}} tickFormatter={v=>`${(v/1000).toFixed(0)}K`} />
                    <Tooltip formatter={(v)=>`AED ${parseFloat(v).toLocaleString()}`} />
                    <Legend />
                    <Bar dataKey="import_cost" name="Import" fill="#2563eb" radius={[3,3,0,0]} />
                    <Bar dataKey="export_cost" name="Export" fill="#16a34a" radius={[3,3,0,0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}

            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:16}}>
              <div className="card">
                <div className="card-title" style={{marginBottom:12}}>Import clearance records</div>
                <table>
                  <thead><tr><th>PO</th><th>Vendor</th><th>Project</th><th>Cost</th><th>Status</th></tr></thead>
                  <tbody>
                    {importData.map((r,i)=>(
                      <tr key={i}>
                        <td style={{fontWeight:500,color:'var(--primary)'}}>{r.po_number}</td>
                        <td>{r.vendor}</td>
                        <td>{r.project_code||'—'}</td>
                        <td>AED {parseFloat(r.total_cost||0).toLocaleString()}</td>
                        <td><span className={`badge ${r.clearance_status==='Cleared'?'badge-success':r.clearance_status==='In Progress'?'badge-warning':'badge-neutral'}`}>{r.clearance_status}</span></td>
                      </tr>
                    ))}
                    {!importData.length && <tr><td colSpan={5} style={{textAlign:'center',color:'var(--text-muted)',padding:20}}>No data yet</td></tr>}
                  </tbody>
                </table>
              </div>

              <div className="card">
                <div className="card-title" style={{marginBottom:12}}>Export records</div>
                <table>
                  <thead><tr><th>SO</th><th>Customer</th><th>Project</th><th>Cost</th><th>Status</th></tr></thead>
                  <tbody>
                    {exportData.map((r,i)=>(
                      <tr key={i}>
                        <td style={{fontWeight:500,color:'var(--primary)'}}>{r.so_number}</td>
                        <td>{r.customer}</td>
                        <td>{r.project_code||'—'}</td>
                        <td>AED {parseFloat(r.total_cost||0).toLocaleString()}</td>
                        <td><span className={`badge ${r.doc_status==='Completed'?'badge-success':r.doc_status==='In Progress'?'badge-warning':'badge-neutral'}`}>{r.doc_status}</span></td>
                      </tr>
                    ))}
                    {!exportData.length && <tr><td colSpan={5} style={{textAlign:'center',color:'var(--text-muted)',padding:20}}>No data yet</td></tr>}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>
    </>
  )
}
