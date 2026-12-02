// ExportSOList.jsx
import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { exportAPI } from '../../services/api'

export default function ExportSOList() {
  const [sos, setSOs] = useState([])
  const [loading, setLoading] = useState(true)
  const navigate = useNavigate()

  useEffect(() => { exportAPI.getSOs().then(r=>setSOs(r.data)).finally(()=>setLoading(false)) }, [])

  const daysBadge = d => d==null?'badge-neutral':d<=3?'badge-danger':d<=7?'badge-warning':'badge-success'
  const docBadge = s => s==='Completed'?'badge-success':s==='In Progress'?'badge-warning':'badge-neutral'

  return (
    <>
      <div className="topbar">
        <h2>Export — SO Queue</h2>
        <div className="topbar-actions"><button className="btn btn-primary" onClick={()=>navigate('/upload')}>↑ Upload new file</button></div>
      </div>
      <div className="page-content">
        {loading ? <div className="spinner"/> : (
          <div className="card" style={{padding:0,overflow:'hidden'}}>
            <table>
              <thead><tr><th>SO number</th><th>Customer</th><th>Destination</th><th>Incoterms</th><th>Value</th><th>Ship date</th><th>Days left</th><th>Documents</th><th></th></tr></thead>
              <tbody>
                {sos.map(s=>(
                  <tr key={s.id} className="clickable" onClick={()=>navigate(`/export/${s.id}`)}>
                    <td style={{color:'var(--primary)',fontWeight:500}}>{s.so_number}</td>
                    <td>{s.customer}</td>
                    <td>{s.destination||'—'}</td>
                    <td><span className="badge badge-neutral">{s.incoterms}</span></td>
                    <td style={{fontWeight:500}}>{s.currency} {parseFloat(s.so_value||0).toLocaleString()}</td>
                    <td>{s.required_ship_date?new Date(s.required_ship_date).toLocaleDateString():'—'}</td>
                    <td><span className={`badge ${daysBadge(s.days_left)}`}>{s.days_left!=null?`${s.days_left}d`:'—'}</span></td>
                    <td><span className={`badge ${docBadge(s.doc_status)}`}>{s.doc_status}</span></td>
                    <td><button className="btn btn-sm" onClick={e=>{e.stopPropagation();navigate(`/export/${s.id}`)}}>Open →</button></td>
                  </tr>
                ))}
                {!sos.length && <tr><td colSpan={9} style={{textAlign:'center',color:'var(--text-muted)',padding:32}}>No export SOs yet. Upload an SO file to populate the queue.</td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  )
}
