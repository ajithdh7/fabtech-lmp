import { useState, useEffect } from 'react'
import { settingsAPI } from '../services/api'

const FALLBACK_USERS = [
  { id:1, name:'Jyothish',  email:'jyothish@fabtech.ae',  role:'admin',             is_active:true },
  { id:2, name:'Jeffrey',   email:'jeffrey@fabtech.ae',   role:'customs_officer',   is_active:true },
  { id:3, name:'Glorian',   email:'glorian@fabtech.ae',   role:'logistics_officer', is_active:true },
  { id:4, name:'Stephan',   email:'stephan@fabtech.ae',   role:'finance',           is_active:true },
]

export default function Settings() {
  const [tab,       setTab]       = useState('taxcodes')
  const [taxCodes,  setTaxCodes]  = useState([])
  const [accounts,  setAccounts]  = useState([])
  const [users,     setUsers]     = useState(FALLBACK_USERS)
  const [loading,   setLoading]   = useState(true)

  useEffect(() => {
    Promise.all([
      settingsAPI.getTaxCodes(),
      settingsAPI.getPaymentAccounts(),
      settingsAPI.getUsers().catch(() => ({ data: FALLBACK_USERS })),
    ])
      .then(([t, a, u]) => {
        setTaxCodes(t.data)
        setAccounts(a.data)
        setUsers(u.data.length ? u.data : FALLBACK_USERS)
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const roleLabel = r => r?.replace('_', ' ')
  const classBadge = c =>
    c === 'IMPORT' ? 'badge-primary' : c === 'EXPORT' ? 'badge-success' : 'badge-neutral'
  const roleBadgeClass = r =>
    r === 'admin' ? 'badge-danger' :
    r === 'customs_officer' ? 'badge-primary' :
    r === 'logistics_officer' ? 'badge-warning' : 'badge-neutral'

  return (
    <>
      <div className="topbar"><h2>Settings</h2></div>
      <div className="page-content">
        <div className="tabs">
          {[['taxcodes','Tax code mappings'],['accounts','Payment accounts'],['users','Users']].map(([k,label])=>(
            <div key={k} className={`tab${tab===k?' active':''}`} onClick={()=>setTab(k)}>{label}</div>
          ))}
        </div>

        {loading ? <div className="spinner"/> : (
          <>
            {tab==='taxcodes' && (
              <div className="card">
                <div className="card-header">
                  <div className="card-title">Tax code mappings</div>
                  <button className="btn btn-sm btn-primary">+ Add mapping</button>
                </div>
                <table>
                  <thead><tr><th>Tax code</th><th>Description</th><th>Classification</th><th>Auto-queue</th><th></th></tr></thead>
                  <tbody>
                    {taxCodes.map(t=>(
                      <tr key={t.id}>
                        <td style={{fontWeight:600}}>{t.code}</td>
                        <td>{t.description}</td>
                        <td><span className={`badge ${classBadge(t.classification)}`}>{t.classification}</span></td>
                        <td style={{color:'var(--text-muted)'}}>{t.auto_queue}</td>
                        <td><button className="btn btn-sm">Edit</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {tab==='accounts' && (
              <div className="card">
                <div className="card-header">
                  <div className="card-title">Payment accounts</div>
                  <button className="btn btn-sm btn-primary">+ Add account</button>
                </div>
                <table>
                  <thead><tr><th>Account name</th><th>Type</th><th>Used for</th><th>Direction</th><th>Status</th></tr></thead>
                  <tbody>
                    {accounts.map(a=>(
                      <tr key={a.id}>
                        <td style={{fontWeight:500}}>{a.name}</td>
                        <td style={{color:'var(--text-muted)'}}>{a.type}</td>
                        <td style={{color:'var(--text-muted)',fontSize:12}}>{a.used_for}</td>
                        <td><span className="badge badge-neutral">{a.direction}</span></td>
                        <td><span className={`badge ${a.is_active?'badge-success':'badge-neutral'}`}>{a.is_active?'Active':'Inactive'}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {tab==='users' && (
              <div className="card">
                <div className="card-header">
                  <div className="card-title">Fabtech Engineering — Team</div>
                  <button className="btn btn-sm btn-primary">+ Add user</button>
                </div>
                <table>
                  <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th></tr></thead>
                  <tbody>
                    {users.map(u=>(
                      <tr key={u.id}>
                        <td>
                          <div style={{display:'flex',alignItems:'center',gap:8}}>
                            <div style={{
                              width:30,height:30,borderRadius:'50%',
                              background:'var(--bg-accent)',color:'var(--text-accent)',
                              display:'flex',alignItems:'center',justifyContent:'center',
                              fontSize:11,fontWeight:600,flexShrink:0
                            }}>
                              {u.name.slice(0,2).toUpperCase()}
                            </div>
                            <span style={{fontWeight:500}}>{u.name}</span>
                          </div>
                        </td>
                        <td style={{color:'var(--text-muted)'}}>{u.email}</td>
                        <td>
                          <span className={`badge ${roleBadgeClass(u.role)}`}
                            style={{textTransform:'capitalize'}}>
                            {roleLabel(u.role)}
                          </span>
                        </td>
                        <td>
                          <span className={`badge ${u.is_active?'badge-success':'badge-neutral'}`}>
                            {u.is_active?'Active':'Inactive'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </div>
    </>
  )
}
