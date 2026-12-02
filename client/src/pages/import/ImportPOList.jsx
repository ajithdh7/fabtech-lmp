import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { importAPI } from '../../services/api'

export default function ImportPOList() {
  const [pos, setPOs] = useState([])
  const [loading, setLoading] = useState(true)
  const navigate = useNavigate()

  useEffect(() => { importAPI.getPOs().then(r=>setPOs(r.data)).finally(()=>setLoading(false)) }, [])

  const shipBadge = s => ({ 'Pending':'badge-neutral','In Transit':'badge-primary','Arrived':'badge-success' }[s]||'badge-neutral')
  const clearBadge = s => ({ 'Not Started':'badge-neutral','In Progress':'badge-warning','Cleared':'badge-success' }[s]||'badge-neutral')
  const daysColor = d => d>30?'var(--danger)':d>14?'var(--warning)':'var(--success)'

  return (
    <>
      <div className="topbar">
        <h2>Import — PO Queue</h2>
        <div className="topbar-actions">
          <button className="btn btn-primary" onClick={()=>navigate('/upload')}>↑ Upload new file</button>
        </div>
      </div>
      <div className="page-content">
        {loading ? <div className="spinner"/> : (
          <div className="card" style={{padding:0,overflow:'hidden'}}>
            <table>
              <thead><tr><th>PO number</th><th>Vendor</th><th>Incoterms</th><th>Value</th><th>ETA</th><th>Shipment</th><th>Clearance</th><th>Days out</th><th></th></tr></thead>
              <tbody>
                {pos.map(p=>(
                  <tr key={p.id} className="clickable" onClick={()=>navigate(`/import/${p.id}`)}>
                    <td style={{color:'var(--primary)',fontWeight:500}}>{p.po_number}</td>
                    <td>{p.vendor}</td>
                    <td><span className="badge badge-neutral">{p.incoterms}</span></td>
                    <td style={{fontWeight:500}}>{p.currency} {parseFloat(p.po_value||0).toLocaleString()}</td>
                    <td>{p.expected_date ? new Date(p.expected_date).toLocaleDateString() : '—'}</td>
                    <td><span className={`badge ${shipBadge(p.shipment_status)}`}>{p.shipment_status}</span></td>
                    <td><span className={`badge ${clearBadge(p.clearance_status)}`}>{p.clearance_status}</span></td>
                    <td><span style={{color:daysColor(p.days_outstanding),fontWeight:500}}>{p.days_outstanding}d</span></td>
                    <td><button className="btn btn-sm" onClick={e=>{e.stopPropagation();navigate(`/import/${p.id}`)}}>Open →</button></td>
                  </tr>
                ))}
                {!pos.length && <tr><td colSpan={9} style={{textAlign:'center',color:'var(--text-muted)',padding:32}}>No import POs yet. Upload a PO file to populate the queue.</td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  )
}
