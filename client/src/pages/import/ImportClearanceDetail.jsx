import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { importAPI } from '../../services/api'

export default function ImportClearanceDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [record, setRecord] = useState(null)
  const [activities, setActivities] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(null)
  const [expanded, setExpanded] = useState(null)
  const [forms, setForms] = useState({})
  const [completing, setCompleting] = useState(false)

  useEffect(() => {
    importAPI.getClearance(id).then(r=>{
      setRecord(r.data)
      setActivities(r.data.activities||[])
      const initForms = {}
      r.data.activities?.forEach(a=>{ initForms[a.id]={reference_number:a.reference_number||'',amount:a.amount||'',payment_date:a.payment_date?.split('T')[0]||'',notes:a.notes||''} })
      setForms(initForms)
    }).finally(()=>setLoading(false))
  }, [id])

  const saveActivity = async (act, status) => {
    setSaving(act.id)
    const { data } = await importAPI.updateActivity(id, act.id, { status, ...forms[act.id] })
    setActivities(prev=>prev.map(a=>a.id===act.id?{...a,...data}:a))
    setExpanded(null)
    setSaving(null)
  }

  const complete = async () => {
    setCompleting(true)
    await importAPI.completeClearance(id)
    navigate('/import/clearance')
  }

  const totalCost = activities.filter(a=>a.status==='done').reduce((s,a)=>s+parseFloat(a.amount||0),0)
  const doneCount = activities.filter(a=>a.status==='done'||a.status==='na').length
  const allDone = doneCount === activities.length && activities.length > 0

  if (loading) return <><div className="topbar"><h2>Import — Clearance</h2></div><div className="page-content"><div className="spinner"/></div></>

  return (
    <>
      <div className="topbar">
        <h2>Import — Clearance</h2>
        <div className="topbar-actions">
          {allDone && record?.status !== 'Cleared' && <button className="btn btn-primary" onClick={complete} disabled={completing}>{completing?'Completing…':'Mark as Cleared ✓'}</button>}
        </div>
      </div>
      <div className="page-content">
        <div className="back-link" onClick={()=>navigate('/import/clearance')}>← Back to clearance list</div>

        <div style={{display:'flex',alignItems:'center',gap:16,marginBottom:16}}>
          <div><span style={{fontSize:13,color:'var(--text-muted)'}}>Ref: </span><span style={{fontWeight:600}}>{record?.ref_number}</span></div>
          <div><span style={{fontSize:13,color:'var(--text-muted)'}}>PO: </span><span style={{color:'var(--primary)',fontWeight:500}}>{record?.po_number}</span></div>
          <div style={{marginLeft:'auto',display:'flex',alignItems:'center',gap:10}}>
            <span style={{fontSize:12,color:'var(--text-muted)'}}>{doneCount}/{activities.length} complete</span>
            <div className="progress-bar" style={{width:120}}><div className="progress-fill" style={{width:`${activities.length?Math.round(doneCount/activities.length*100):0}%`}}/></div>
          </div>
        </div>

        <div className="detail-grid" style={{marginBottom:16}}>
          <div className="detail-field"><div className="detail-label">Vendor</div><div className="detail-value">{record?.vendor}</div></div>
          <div className="detail-field"><div className="detail-label">Project code</div><div className="detail-value">{record?.project_code||'—'}</div></div>
          <div className="detail-field"><div className="detail-label">Incoterms</div><div className="detail-value">{record?.incoterms}</div></div>
          <div className="detail-field"><div className="detail-label">Assigned officer</div><div className="detail-value">{record?.officer_name||'—'}</div></div>
        </div>

        <div className="section-title">Clearance activities</div>
        {activities.map((act, i) => (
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
                {act.status !== 'done' && <button className="btn btn-sm" onClick={()=>setExpanded(expanded===act.id?null:act.id)}>{expanded===act.id?'Cancel':'Record'}</button>}
                {act.status === 'pending' && <button className="btn btn-sm" onClick={()=>saveActivity(act,'na')}>N/A</button>}
                {act.status === 'done' && <button className="btn btn-sm" onClick={()=>setExpanded(expanded===act.id?null:act.id)}>Edit</button>}
              </div>
            </div>
            {expanded===act.id && (
              <div style={{marginTop:12,borderTop:'1px solid var(--border)',paddingTop:12}}>
                <div className="form-grid">
                  <div className="form-group"><label className="form-label">Reference number</label><input className="form-control" value={forms[act.id]?.reference_number||''} onChange={e=>setForms(f=>({...f,[act.id]:{...f[act.id],reference_number:e.target.value}}))} placeholder="Reference" /></div>
                  <div className="form-group"><label className="form-label">Amount (AED)</label><input className="form-control" type="number" value={forms[act.id]?.amount||''} onChange={e=>setForms(f=>({...f,[act.id]:{...f[act.id],amount:e.target.value}}))} placeholder="0.00" /></div>
                  <div className="form-group"><label className="form-label">Payment date</label><input className="form-control" type="date" value={forms[act.id]?.payment_date||''} onChange={e=>setForms(f=>({...f,[act.id]:{...f[act.id],payment_date:e.target.value}}))} /></div>
                  <div className="form-group"><label className="form-label">Notes</label><input className="form-control" value={forms[act.id]?.notes||''} onChange={e=>setForms(f=>({...f,[act.id]:{...f[act.id],notes:e.target.value}}))} placeholder="Optional notes" /></div>
                </div>
                <button className="btn btn-primary btn-sm" onClick={()=>saveActivity(act,'done')} disabled={saving===act.id}>{saving===act.id?'Saving…':'Save activity'}</button>
              </div>
            )}
          </div>
        ))}

        <div className="cost-summary" style={{marginTop:16}}>
          <div style={{fontWeight:600,marginBottom:10}}>Cost summary</div>
          {activities.filter(a=>a.status==='done').map(a=>(
            <div key={a.id} className="cost-row"><span>{a.activity_name}</span><span>AED {parseFloat(a.amount||0).toLocaleString()}</span></div>
          ))}
          <div className="cost-row"><span>Total clearance cost</span><span>AED {totalCost.toLocaleString()}</span></div>
        </div>
      </div>
    </>
  )
}
