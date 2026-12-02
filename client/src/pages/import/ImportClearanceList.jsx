// ImportClearanceList.jsx
import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { importAPI } from '../../services/api'

export function ImportClearanceList() {
  const [records, setRecords] = useState([])
  const [loading, setLoading] = useState(true)
  const navigate = useNavigate()

  useEffect(() => { importAPI.getClearances().then(r=>setRecords(r.data)).finally(()=>setLoading(false)) }, [])

  return (
    <>
      <div className="topbar"><h2>Import — Clearance</h2></div>
      <div className="page-content">
        {loading ? <div className="spinner"/> : (
          <div className="card" style={{padding:0,overflow:'hidden'}}>
            <table>
              <thead><tr><th>Ref</th><th>PO number</th><th>Vendor</th><th>Officer</th><th>Progress</th><th>Total cost</th><th>Status</th><th></th></tr></thead>
              <tbody>
                {records.map(r=>(
                  <tr key={r.id} className="clickable" onClick={()=>navigate(`/import/clearance/${r.id}`)}>
                    <td style={{color:'var(--primary)',fontWeight:500}}>{r.ref_number}</td>
                    <td>{r.po_number}</td>
                    <td>{r.vendor}</td>
                    <td>{r.officer_name||'—'}</td>
                    <td>
                      <div style={{display:'flex',alignItems:'center',gap:8}}>
                        <div className="progress-bar" style={{width:80}}><div className="progress-fill" style={{width:`${r.total_count>0?Math.round(r.done_count/r.total_count*100):0}%`}}/></div>
                        <span style={{fontSize:11,color:'var(--text-muted)'}}>{r.done_count}/{r.total_count}</span>
                      </div>
                    </td>
                    <td style={{fontWeight:500}}>AED {parseFloat(r.total_cost||0).toLocaleString()}</td>
                    <td><span className={`badge ${r.status==='Cleared'?'badge-success':'badge-warning'}`}>{r.status}</span></td>
                    <td><button className="btn btn-sm" onClick={e=>{e.stopPropagation();navigate(`/import/clearance/${r.id}`)}}>Open →</button></td>
                  </tr>
                ))}
                {!records.length && <tr><td colSpan={8} style={{textAlign:'center',color:'var(--text-muted)',padding:32}}>No clearance records yet. Convert an arrived PO to start.</td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  )
}

export default ImportClearanceList
