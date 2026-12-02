import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { exportAPI } from '../../services/api'

const DOCS = ['Commercial Invoice','Packing List','Bill of Lading / AWB','Certificate of Origin']

export default function ExportSODetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [so, setSO] = useState(null)
  const [loading, setLoading] = useState(true)
  const [initing, setIniting] = useState(false)
  const docRef = useRef()

  useEffect(() => { exportAPI.getSO(id).then(r=>setSO(r.data)).finally(()=>setLoading(false)) }, [id])

  const initActivities = async () => {
    setIniting(true)
    await exportAPI.initActivities(id)
    const { data } = await exportAPI.getSO(id)
    setSO(data)
    setIniting(false)
  }

  const uploadDoc = async (e) => {
    const file = e.target.files[0]; if(!file) return
    const fd = new FormData(); fd.append('file',file); fd.append('doc_type','General')
    const { data } = await exportAPI.uploadDoc(id, fd)
    setSO(prev=>({...prev,documents:[...(prev.documents||[]),data]}))
  }

  if (loading) return <><div className="topbar"><h2>Export — SO Detail</h2></div><div className="page-content"><div className="spinner"/></div></>

  return (
    <>
      <div className="topbar">
        <h2>Export — SO Detail</h2>
        <div className="topbar-actions">
          {(!so.activities||so.activities.length===0) && <button className="btn btn-primary" onClick={initActivities} disabled={initing}>{initing?'Starting…':'Start export activities →'}</button>}
          {so.activities?.length>0 && <button className="btn btn-primary" onClick={()=>navigate(`/export/${id}/activities`)}>Manage activities →</button>}
        </div>
      </div>
      <div className="page-content">
        <div className="back-link" onClick={()=>navigate('/export')}>← Back to SO queue</div>

        <div className="detail-grid">
          <div className="detail-field"><div className="detail-label">SO number</div><div className="detail-value">{so.so_number}</div></div>
          <div className="detail-field"><div className="detail-label">Customer</div><div className="detail-value">{so.customer}</div></div>
          <div className="detail-field"><div className="detail-label">Destination</div><div className="detail-value">{so.destination||'—'}</div></div>
          <div className="detail-field"><div className="detail-label">Incoterms</div><div className="detail-value">{so.incoterms}</div></div>
          <div className="detail-field"><div className="detail-label">SO value</div><div className="detail-value">{so.currency} {parseFloat(so.so_value||0).toLocaleString()}</div></div>
          <div className="detail-field"><div className="detail-label">Project code</div><div className="detail-value">{so.project_code||'—'}</div></div>
          <div className="detail-field"><div className="detail-label">Required ship date</div><div className="detail-value">{so.required_ship_date?new Date(so.required_ship_date).toLocaleDateString():'—'}</div></div>
          <div className="detail-field"><div className="detail-label">Doc status</div><div className="detail-value"><span className={`badge ${so.doc_status==='Completed'?'badge-success':so.doc_status==='In Progress'?'badge-warning':'badge-neutral'}`}>{so.doc_status}</span></div></div>
        </div>

        <div className="card">
          <div className="section-title">Export documents</div>
          {DOCS.map(docType=>{
            const uploaded = so.documents?.find(d=>d.doc_type===docType)
            return (
              <div key={docType} style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'8px 0',borderBottom:'1px solid var(--border)'}}>
                <span style={{fontSize:13}}>{docType}</span>
                <span className={`badge ${uploaded?'badge-success':'badge-warning'}`}>{uploaded?'Uploaded':'Pending'}</span>
              </div>
            )
          })}
          <input ref={docRef} type="file" style={{display:'none'}} onChange={uploadDoc} />
          <button className="btn btn-sm" style={{marginTop:12}} onClick={()=>docRef.current?.click()}>↑ Upload document</button>
        </div>
      </div>
    </>
  )
}
