import { useState, useEffect, useRef } from 'react'
import { uploadAPI } from '../services/api'

export default function Upload() {
  const [history, setHistory] = useState([])
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [fileType, setFileType] = useState('PO')
  const [dragging, setDragging] = useState(false)
  const inputRef = useRef()

  useEffect(() => { uploadAPI.history().then(r => setHistory(r.data)) }, [])

  const handleFile = async (file) => {
    if (!file) return
    setLoading(true); setError(''); setResult(null)
    const fd = new FormData()
    fd.append('file', file)
    try {
      const endpoint = fileType === 'PO' ? uploadAPI.uploadPO : uploadAPI.uploadSO
      const { data } = await endpoint(fd)
      setResult(data)
      uploadAPI.history().then(r => setHistory(r.data))
    } catch (err) {
      setError(err.response?.data?.error || 'Upload failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <div className="topbar"><h2>Upload PO / SO</h2></div>
      <div className="page-content">
        <div className="card">
          <div className="card-title" style={{marginBottom:8}}>File type</div>
          <div style={{display:'flex',gap:10,marginBottom:16}}>
            {['PO','SO'].map(t => (
              <button key={t} className={`btn${fileType===t?' btn-primary':''}`} onClick={()=>setFileType(t)}>
                {t === 'PO' ? 'Import PO file' : 'Export SO file'}
              </button>
            ))}
          </div>
          <p style={{fontSize:13,color:'var(--text-muted)',marginBottom:16}}>
            Upload a CSV or Excel export from SAP B1. The system will detect {fileType==='PO'?'Import':'Export'} records automatically using tax code mappings and UDF flags.
          </p>
          <div
            className={`upload-zone${dragging?' active':''}`}
            onClick={() => inputRef.current?.click()}
            onDragOver={e=>{e.preventDefault();setDragging(true)}}
            onDragLeave={()=>setDragging(false)}
            onDrop={e=>{e.preventDefault();setDragging(false);handleFile(e.dataTransfer.files[0])}}
          >
            <div style={{fontSize:32,marginBottom:8}}>☁</div>
            <div style={{fontWeight:600,marginBottom:4}}>Drop your file here or click to browse</div>
            <div style={{fontSize:12,color:'var(--text-muted)'}}>Supports .xlsx, .xls, .csv — max 10 MB</div>
          </div>
          <input ref={inputRef} type="file" accept=".xlsx,.xls,.csv" style={{display:'none'}} onChange={e=>handleFile(e.target.files[0])} />

          {loading && <div style={{textAlign:'center',marginTop:16,color:'var(--text-muted)'}}>Processing file…</div>}
          {error && <div className="alert alert-danger" style={{marginTop:12}}>{error}</div>}
          {result && (
            <div style={{marginTop:16}}>
              <div className="alert alert-success">File processed successfully</div>
              <div className="kpi-grid" style={{gridTemplateColumns:'repeat(3,1fr)',marginBottom:0}}>
                <div className="kpi"><div className="kpi-label">Import detected</div><div className="kpi-val">{result.detected.import}</div></div>
                <div className="kpi"><div className="kpi-label">Export detected</div><div className="kpi-val">{result.detected.export}</div></div>
                <div className="kpi"><div className="kpi-label">Local / excluded</div><div className="kpi-val">{result.detected.local}</div></div>
              </div>
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-header"><div className="card-title">Upload history</div></div>
          <table>
            <thead><tr><th>File</th><th>Type</th><th>Uploaded</th><th>Import</th><th>Export</th><th>Local</th><th>Status</th></tr></thead>
            <tbody>
              {history.map(h => (
                <tr key={h.id}>
                  <td style={{fontWeight:500}}>{h.file_name}</td>
                  <td><span className="badge badge-neutral">{h.record_type}</span></td>
                  <td style={{color:'var(--text-muted)'}}>{new Date(h.created_at).toLocaleString()}</td>
                  <td>{h.detected_import}</td>
                  <td>{h.detected_export}</td>
                  <td>{h.detected_local}</td>
                  <td><span className="badge badge-success">{h.status}</span></td>
                </tr>
              ))}
              {!history.length && <tr><td colSpan={7} style={{textAlign:'center',color:'var(--text-muted)',padding:20}}>No uploads yet</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </>
  )
}
