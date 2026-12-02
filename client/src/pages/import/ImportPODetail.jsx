import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { importAPI } from '../../services/api'

const INCOTERMS_SELLER_FREIGHT = ['CIF','CIP','DAP','DDP','DPU']

export default function ImportPODetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [po, setPO] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [converting, setConverting] = useState(false)
  const [shipForm, setShipForm] = useState({})
  const docRef = useRef()

  useEffect(() => {
    importAPI.getPO(id).then(r=>{setPO(r.data);setShipForm({shipment_status:r.data.shipment_status,freight_forwarder:r.data.freight_forwarder||'',booking_ref:r.data.booking_ref||'',bl_awb:r.data.bl_awb||'',vessel:r.data.vessel||''})}).finally(()=>setLoading(false))
  }, [id])

  const saveShipment = async () => {
    setSaving(true)
    const { data } = await importAPI.updateShipment(id, shipForm)
    setPO(prev=>({...prev,...data}))
    setSaving(false)
  }

  const handleConvert = async () => {
    setConverting(true)
    try {
      await importAPI.convertToClearance(id)
      navigate('/import/clearance')
    } catch { setConverting(false) }
  }

  const uploadDoc = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    const fd = new FormData(); fd.append('file', file); fd.append('doc_type', 'General')
    const { data } = await importAPI.uploadDoc(id, fd)
    setPO(prev=>({...prev,documents:[...(prev.documents||[]),data]}))
  }

  if (loading) return <><div className="topbar"><h2>Import — PO Detail</h2></div><div className="page-content"><div className="spinner"/></div></>

  const sellerHandlesFreight = INCOTERMS_SELLER_FREIGHT.includes(po?.incoterms)
  const canConvert = po?.shipment_status === 'Arrived' && po?.clearance_status === 'Not Started'

  return (
    <>
      <div className="topbar">
        <h2>Import — PO Detail</h2>
        <div className="topbar-actions">
          {canConvert && <button className="btn btn-primary" onClick={handleConvert} disabled={converting}>{converting?'Converting…':'Convert to Clearance →'}</button>}
          {po?.clearance_status === 'In Progress' && <button className="btn btn-primary" onClick={()=>navigate('/import/clearance')}>View Clearance →</button>}
        </div>
      </div>
      <div className="page-content">
        <div className="back-link" onClick={()=>navigate('/import')}>← Back to PO queue</div>

        <div className="detail-grid">
          <div className="detail-field"><div className="detail-label">PO number</div><div className="detail-value">{po.po_number}</div></div>
          <div className="detail-field"><div className="detail-label">Vendor</div><div className="detail-value">{po.vendor}</div></div>
          <div className="detail-field"><div className="detail-label">Incoterms</div><div className="detail-value">{po.incoterms}</div></div>
          <div className="detail-field"><div className="detail-label">PO value</div><div className="detail-value">{po.currency} {parseFloat(po.po_value||0).toLocaleString()}</div></div>
          <div className="detail-field"><div className="detail-label">Expected delivery</div><div className="detail-value">{po.expected_date ? new Date(po.expected_date).toLocaleDateString() : '—'}</div></div>
          <div className="detail-field"><div className="detail-label">Project code</div><div className="detail-value">{po.project_code || '—'}</div></div>
        </div>

        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:16}}>
          <div className="card">
            <div className="section-title">Shipment tracking</div>
            <div className="form-group">
              <label className="form-label">Shipment status</label>
              <select className="form-control" value={shipForm.shipment_status} onChange={e=>setShipForm(f=>({...f,shipment_status:e.target.value}))}>
                <option>Pending</option><option>In Transit</option><option>Arrived</option>
              </select>
            </div>
            {sellerHandlesFreight ? (
              <>
                <div className="form-group"><label className="form-label">BL / AWB number</label><input className="form-control" value={shipForm.bl_awb} onChange={e=>setShipForm(f=>({...f,bl_awb:e.target.value}))} placeholder="e.g. MSCUB7821498" /></div>
                <div className="form-group"><label className="form-label">Vessel / carrier</label><input className="form-control" value={shipForm.vessel} onChange={e=>setShipForm(f=>({...f,vessel:e.target.value}))} placeholder="e.g. MSC Allegria" /></div>
              </>
            ) : (
              <>
                <div className="form-group"><label className="form-label">Freight forwarder</label>
                  <select className="form-control" value={shipForm.freight_forwarder} onChange={e=>setShipForm(f=>({...f,freight_forwarder:e.target.value}))}>
                    <option value="">Select…</option><option>Aramex</option><option>DHL Global Forwarding</option><option>Agility</option><option>Kuehne + Nagel</option>
                  </select>
                </div>
                <div className="form-group"><label className="form-label">Booking reference</label><input className="form-control" value={shipForm.booking_ref} onChange={e=>setShipForm(f=>({...f,booking_ref:e.target.value}))} placeholder="Booking ref" /></div>
              </>
            )}
            <button className="btn btn-primary" onClick={saveShipment} disabled={saving}>{saving?'Saving…':'Save shipment details'}</button>
          </div>

          <div className="card">
            <div className="section-title">Documents</div>
            {['Commercial Invoice','Packing List','Bill of Lading / AWB','Certificate of Origin'].map(docType => {
              const uploaded = po.documents?.find(d=>d.doc_type===docType)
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
      </div>
    </>
  )
}
