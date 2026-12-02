import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import FABTECH_LOGO from '../assets/logo'

const ROLES = [
  { key: 'logistics_officer', label: 'Logistics Officer', icon: '📦' },
  { key: 'customs_officer',   label: 'Customs Officer',   icon: '✅' },
  { key: 'finance',           label: 'Finance',           icon: '📊' },
  { key: 'admin',             label: 'Admin',             icon: '⚙️' },
]

export default function Login() {
  const [email, setEmail]       = useState('')
  const [password, setPassword] = useState('')
  const [showPwd, setShowPwd]   = useState(false)
  const [remember, setRemember] = useState(false)
  const [error, setError]       = useState('')
  const [success, setSuccess]   = useState(false)
  const [loading, setLoading]   = useState(false)
  const [role, setRole]         = useState('logistics_officer')
  const { login } = useAuth()
  const navigate  = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(''); setLoading(true)
    try {
      await login(email, password)
      setSuccess(true)
      setTimeout(() => navigate('/dashboard'), 1000)
    } catch (err) {
      setError(err.response?.data?.error || 'Invalid email or password.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={s.page}>
      <div style={s.card}>

        {/* ── LEFT PANEL ── */}
        <div style={s.left}>
          <div style={s.circle1} />
          <div style={s.circle2} />

          {/* Brand header with REAL Fabtech logo */}
          <div style={s.brandRow}>
            <img
              src={FABTECH_LOGO}
              alt="Fabtech Engineering LLC"
              style={s.logoImg}
            />
            <div>
              <div style={s.company}>Fabtech Engineering LLC</div>
              <div style={s.portalLabel}>Logistics Management Portal</div>
            </div>
          </div>

          <div style={s.heroContent}>
            <h2 style={s.heroH2}>Manage your supply chain with precision</h2>
            <p style={s.heroP}>
              Track import POs, manage customs clearance, and streamline
              export operations — all in one place.
            </p>
            <div style={s.statRow}>
              {[
                ['100%',      'Clearance visibility'],
                ['Real-time', 'Shipment tracking'],
                ['Multi-role','Access control'],
              ].map(([n, l]) => (
                <div key={l} style={s.stat}>
                  <div style={s.statNum}>{n}</div>
                  <div style={s.statLabel}>{l}</div>
                </div>
              ))}
            </div>
          </div>

          <div style={s.leftFooter}>
            © 2024 Fabtech Engineering LLC · All rights reserved.
          </div>
        </div>

        {/* ── RIGHT PANEL ── */}
        <div style={s.right}>
          <div style={{ marginBottom: 28 }}>
            <h3 style={s.formTitle}>Sign in to your account</h3>
            <p style={s.formSub}>Enter your credentials to access the LMP portal</p>
          </div>

          {success && (
            <div style={{...s.msg, ...s.msgSuccess}}>
              ✓ Signed in successfully — redirecting…
            </div>
          )}
          {error && (
            <div style={{...s.msg, ...s.msgError}}>⚠ {error}</div>
          )}

          {/* Role selector */}
          <div style={{ marginBottom: 18 }}>
            <label style={s.label}>Select your role</label>
            <div style={s.roleGrid}>
              {ROLES.map(r => (
                <button
                  key={r.key}
                  type="button"
                  style={role === r.key ? {...s.roleBtn, ...s.roleBtnActive} : s.roleBtn}
                  onClick={() => setRole(r.key)}
                >
                  <span>{r.icon}</span> {r.label}
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleSubmit}>
            <div style={s.formGroup}>
              <label style={s.label}>Email address</label>
              <input
                style={s.input}
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="you@fabtech.ae"
                required
                autoComplete="email"
              />
            </div>

            <div style={s.formGroup}>
              <label style={s.label}>Password</label>
              <div style={{ position: 'relative' }}>
                <input
                  style={s.input}
                  type={showPwd ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPwd(!showPwd)}
                  style={s.eyeBtn}
                >
                  {showPwd ? '🙈' : '👁'}
                </button>
              </div>
            </div>

            <div style={s.optRow}>
              <label style={s.rememberLabel}>
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={e => setRemember(e.target.checked)}
                  style={{ marginRight: 6 }}
                />
                Remember me for 7 days
              </label>
              <a href="#" style={s.forgotLink}>Forgot password?</a>
            </div>

            <button
              type="submit"
              disabled={loading || success}
              style={{
                ...s.loginBtn,
                opacity: loading || success ? 0.85 : 1,
                background: success ? '#388e3c' : '#1a237e',
              }}
            >
              {loading ? 'Signing in…' : success ? '✓ Signed in' : 'Sign in →'}
            </button>
          </form>

          <div style={s.dividerRow}>
            <div style={s.divLine}/>
            <span style={s.divText}>or continue with</span>
            <div style={s.divLine}/>
          </div>

          <button style={s.ssoBtn}>
            <svg width="15" height="15" viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
            </svg>
            Sign in with Google SSO
          </button>

          <div style={s.rightFooter}>
            Need access? Contact your system administrator.<br/>
            <span>Fabtech Engineering LLC · Sharjah, UAE</span>
          </div>
        </div>

      </div>
    </div>
  )
}

const s = {
  page:         { minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center', background:'#eceff1', padding:'24px' },
  card:         { display:'flex', width:'100%', maxWidth:900, borderRadius:16, overflow:'hidden', boxShadow:'0 12px 48px rgba(0,0,0,0.15)' },
  left:         { width:'52%', background:'#0d1b3e', padding:'44px 40px', display:'flex', flexDirection:'column', justifyContent:'space-between', position:'relative', overflow:'hidden' },
  circle1:      { position:'absolute', width:320, height:320, borderRadius:'50%', background:'rgba(255,255,255,0.04)', top:-100, right:-80 },
  circle2:      { position:'absolute', width:200, height:200, borderRadius:'50%', background:'rgba(255,255,255,0.03)', bottom:40, left:-60 },
  brandRow:     { display:'flex', alignItems:'center', gap:14, position:'relative', zIndex:1 },
  logoImg:      { width:52, height:52, objectFit:'contain', filter:'brightness(0) invert(1)', flexShrink:0 },
  company:      { fontSize:15, fontWeight:600, color:'#fff', lineHeight:1.25 },
  portalLabel:  { fontSize:10, color:'rgba(255,255,255,0.4)', textTransform:'uppercase', letterSpacing:'0.08em', marginTop:2 },
  heroContent:  { position:'relative', zIndex:1 },
  heroH2:       { fontSize:26, fontWeight:500, color:'#fff', lineHeight:1.35, marginBottom:12 },
  heroP:        { fontSize:13, color:'rgba(255,255,255,0.55)', lineHeight:1.75, maxWidth:290 },
  statRow:      { display:'flex', gap:20, marginTop:30 },
  stat:         { borderLeft:'2px solid #3d5afe', paddingLeft:12 },
  statNum:      { fontSize:17, fontWeight:600, color:'#fff' },
  statLabel:    { fontSize:10, color:'rgba(255,255,255,0.4)', marginTop:2 },
  leftFooter:   { fontSize:11, color:'rgba(255,255,255,0.22)', position:'relative', zIndex:1 },
  right:        { width:'48%', background:'#ffffff', padding:'44px 40px', display:'flex', flexDirection:'column', justifyContent:'center' },
  formTitle:    { fontSize:20, fontWeight:600, color:'#0d1b3e', marginBottom:6 },
  formSub:      { fontSize:13, color:'#6b7280' },
  msg:          { padding:'10px 14px', borderRadius:8, fontSize:13, marginBottom:16 },
  msgSuccess:   { background:'#f0fdf4', color:'#166534', border:'1px solid #86efac' },
  msgError:     { background:'#fef2f2', color:'#991b1b', border:'1px solid #fca5a5' },
  label:        { display:'block', fontSize:11, fontWeight:600, color:'#374151', marginBottom:6, textTransform:'uppercase', letterSpacing:'0.05em' },
  roleGrid:     { display:'grid', gridTemplateColumns:'1fr 1fr', gap:8 },
  roleBtn:      { padding:'8px 10px', border:'1px solid #e5e7eb', borderRadius:8, cursor:'pointer', display:'flex', alignItems:'center', gap:6, fontSize:12, color:'#6b7280', background:'#f9fafb', transition:'all .12s', fontFamily:'inherit' },
  roleBtnActive:{ borderColor:'#1a237e', background:'#e8eaf6', color:'#1a237e', fontWeight:500 },
  formGroup:    { marginBottom:16 },
  input:        { width:'100%', padding:'9px 12px', fontSize:13, border:'1px solid #d1d5db', borderRadius:8, background:'#f9fafb', color:'#111827', outline:'none', fontFamily:'inherit' },
  eyeBtn:       { position:'absolute', right:10, top:'50%', transform:'translateY(-50%)', background:'none', border:'none', cursor:'pointer', fontSize:14 },
  optRow:       { display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:20 },
  rememberLabel:{ display:'flex', alignItems:'center', fontSize:12, color:'#6b7280', cursor:'pointer' },
  forgotLink:   { fontSize:12, color:'#1a237e', textDecoration:'none' },
  loginBtn:     { width:'100%', padding:'10px', fontSize:13, fontWeight:600, border:'none', borderRadius:8, cursor:'pointer', color:'#fff', letterSpacing:'0.02em', transition:'background .15s', fontFamily:'inherit' },
  dividerRow:   { display:'flex', alignItems:'center', gap:10, margin:'16px 0' },
  divLine:      { flex:1, height:1, background:'#e5e7eb' },
  divText:      { fontSize:11, color:'#9ca3af', whiteSpace:'nowrap' },
  ssoBtn:       { width:'100%', padding:'9px', fontSize:12, border:'1px solid #d1d5db', borderRadius:8, background:'#fff', color:'#374151', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', gap:8, fontFamily:'inherit' },
  rightFooter:  { marginTop:24, textAlign:'center', fontSize:11, color:'#9ca3af', lineHeight:1.8 },
}
