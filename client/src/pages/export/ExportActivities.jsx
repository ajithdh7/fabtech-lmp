import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { exportAPI } from '../../services/api'

export default function ExportActivities() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [so, setSO] = useState(null)
  const [activities, setActivities] = useState([])
  const [loading, setLoading] = useState(true)
  const [expanded, setExpanded] = useState(null)
  const [forms, setForms] = useState({})
  const [saving, setSaving] = useState(null)
  const [completing, setCompleting] = useState(false)

  useEffect(() => {
    exportAPI.getSO(id).then(r=>{
      setSO(r.data)
      setActivities(r.data.activities||[])
      const f = {}
      r.data.activities?.forEach(a=>{ f[a.id]={reference_number:a.reference_number||'',amount:a.amount||'',payment_date:a.payment_date?.split('T')[0]||'',notes:a.notes||''} })
      setForms(f)
    }).finally(()=>setLoading(false))
  }, [id])

  const saveActivity = async (act, status) => {
    setSaving(act.id)
    const { data } = await exportAPI.updateActivity(id, act.id, { status, ...forms[act.id] })
    setActivities(prev=>prev.map(a=>a.id===act.id?{...a,...data}:a))
    setExpanded(null); setSaving(null)
  }

  const complete = async () => {
    setCompleting(true)
    await exportAPI.completeSO(id)
    navigate('/export')
  }

  const totalCost = activities.filter(a=>a.status==='done').reduce((s,a)=>s+parseFloat(a.amount||0),0)
  const doneCount = activities.filter(a=>a.status==='done'||a.status==='na').length
  const allDone = doneCount===activities.length && activities.length>0

  if (loading) return <><div className="topbar"><h2>Export — Activities</h2></div><div className="page-content"><div className="spinner"/></div></>

  return (
    <>
      <div className="topbar">
        <h2>Export — Activities</h2>
        <div className="topbar-actions">
          {allDone && so?.doc_status!=='Completed' && <button className="btn btn-primary" onClick={complete} disabled={completing}>{completing?'Completing…':'Mark as Completed ✓'}</button>}
        </div>
      </div>
      <div className="page-content">
        <div className="back-link" onClick={()=>navigate(`/export/${id}`)}>← Back to SO detail</div>

        <div style={{marginBottom:16,fontSize:13,color:'var(--text-muted)'}}>
          SO: <span style={{color:'var(--primary)',fontWeight:500}}>{so?.so_number}</span> — {so?.customer} — {so?.destination} — {doneCount}/{activities.length} activities
        </div>

        {activities.map((act,i)=>(
          <div key={act.id} className="activity-card">
            <div className="activity-header">
              <div>
                <div style={{fontWeight:500,marginBottom:3}}>{i+1}. {act.activity_name}</div>
                <div style={{fontSize:12,color:'var(--text-muted)'}}>💳 {act.account_name}</div>
                {act.status==='done' && <div style={{fontSize:12,color:'var(--text-muted)',marginTop:4}}>Ref: {act.reference_number} · AED {parseFloat(act.amount||0).toLocaleString()}</div>}
              </div>
              <div className="activity-actions">
                <span className={`badge ${act.status==='done'?'badge-success':act.status==='na'?'badge-neutral':'badge-warning'}`}>
                  {act.status==='done'?'Completed':act.status==='na'?'N/A':'Pending'}
                </span>
                {act.status!=='done' && <button className="btn btn-sm" onClick={()=>setExpanded(expanded===act.id?null:act.id)}>{expanded===act.id?'Cancel':'Record'}</button>}
                {act.status==='pending' && <button className="btn btn-sm" onClick={()=>saveActivity(act,'na')}>N/A</button>}
                {act.status==='done' && <button className="btn btn-sm" onClick={()=>setExpanded(expanded===act.id?null:act.id)}>Edit</button>}
              </div>
            </div>
            {expanded===act.id && (
              <div style={{marginTop:12,borderTop:'1px solid var(--border)',paddingTop:12}}>
                <div className="form-grid">
                  <div className="form-group"><label className="form-label">Reference number</label><input className="form-control" value={forms[act.id]?.reference_number||''} onChange={e=>setForms(f=>({...f,[act.id]:{...f[act.id],reference_number:e.target.value}}))} /></div>
                  <div className="form-group"><label className="form-label">Amount (AED)</label><input className="form-control" type="number" value={forms[act.id]?.amount||''} onChange={e=>setForms(f=>({...f,[act.id]:{...f[act.id],amount:e.target.value}}))} /></div>
                  <div className="form-group"><label className="form-label">Payment date</label><input className="form-control" type="date" value={forms[act.id]?.payment_date||''} onChange={e=>setForms(f=>({...f,[act.id]:{...f[act.id],payment_date:e.target.value}}))} /></div>
                  <div className="form-group"><label className="form-label">Notes</label><input className="form-control" value={forms[act.id]?.notes||''} onChange={e=>setForms(f=>({...f,[act.id]:{...f[act.id],notes:e.target.value}}))} /></div>
                </div>
                <button className="btn btn-primary btn-sm" onClick={()=>saveActivity(act,'done')} disabled={saving===act.id}>{saving===act.id?'Saving…':'Save activity'}</button>
              </div>
            )}
          </div>
        ))}

        <div className="cost-summary" style={{marginTop:16}}>
          <div style={{fontWeight:600,marginBottom:10}}>Export cost summary</div>
          {activities.filter(a=>a.status==='done').map(a=>(
            <div key={a.id} className="cost-row"><span>{a.activity_name}</span><span>AED {parseFloat(a.amount||0).toLocaleString()}</span></div>
          ))}
          <div className="cost-row"><span>Total export cost</span><span>AED {totalCost.toLocaleString()}</span></div>
        </div>
      </div>
    </>
  )
}
