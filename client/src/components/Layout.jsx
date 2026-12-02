import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import FABTECH_LOGO from '../assets/logo'

const navItems = [
  { section: 'Overview', items: [
    { to: '/dashboard', label: 'Dashboard', icon: '▦' },
    { to: '/upload',    label: 'Upload PO / SO', icon: '↑' },
  ]},
  { section: 'Import', items: [
    { to: '/import',           label: 'PO Queue',   icon: '⬇' },
    { to: '/import/clearance', label: 'Clearance',  icon: '✓' },
  ]},
  { section: 'Export', items: [
    { to: '/export', label: 'SO Queue', icon: '⬆' },
  ]},
  { section: 'Finance & Admin', items: [
    { to: '/reports',  label: 'Reports',  icon: '▤' },
    { to: '/settings', label: 'Settings', icon: '⚙' },
  ]},
]

export default function Layout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const handleLogout = () => { logout(); navigate('/login') }

  return (
    <div className="app-layout">
      <nav className="sidebar">

        {/* Branded header with real Fabtech logo */}
        <div style={{ background:'#0d1b3e', padding:'14px 16px', borderBottom:'1px solid #1a2a5e' }}>
          <div style={{ display:'flex', alignItems:'center', gap:10 }}>
            <img
              src={FABTECH_LOGO}
              alt="Fabtech"
              style={{ width:34, height:34, objectFit:'contain', filter:'brightness(0) invert(1)', flexShrink:0 }}
            />
            <div>
              <div style={{ fontSize:12, fontWeight:600, color:'#fff', lineHeight:1.2 }}>
                Fabtech Engineering
              </div>
              <div style={{ fontSize:10, color:'rgba(255,255,255,0.38)', marginTop:1, textTransform:'uppercase', letterSpacing:'0.06em' }}>
                LMP Portal
              </div>
            </div>
          </div>
        </div>

        {navItems.map(section => (
          <div className="nav-section" key={section.section}>
            <div className="nav-label">{section.section}</div>
            {section.items.map(item => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
                end={item.to === '/import' || item.to === '/export'}
              >
                <span style={{ fontSize:15 }}>{item.icon}</span>
                {item.label}
              </NavLink>
            ))}
          </div>
        ))}

        <div className="sidebar-user">
          <div className="avatar">
            {user?.name?.split(' ').map(n => n[0]).join('').slice(0, 2)}
          </div>
          <div style={{ flex:1, minWidth:0 }}>
            <div style={{ fontSize:12, fontWeight:500, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
              {user?.name}
            </div>
            <div style={{ fontSize:10, color:'var(--text-muted)', textTransform:'capitalize' }}>
              {user?.role?.replace('_', ' ')}
            </div>
          </div>
          <button className="btn btn-sm" onClick={handleLogout} title="Log out">↩</button>
        </div>
      </nav>

      <div className="main-area">
        <Outlet />
      </div>
    </div>
  )
}
