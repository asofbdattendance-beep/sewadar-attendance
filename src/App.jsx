import { useState, useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import { ToastProvider } from './components/Toast'
import { supabase, ROLES } from './lib/supabase'
import LoginPage from './pages/LoginPage'
import DashboardPage from './pages/DashboardPage'
import ScannerPage from './pages/ScannerPage'
import RecordsPage from './pages/RecordsPage'
import ProfilePage from './pages/ProfilePage'
import AttendanceEntryPage from './pages/AttendanceEntryPage'
import ReportsPage from './pages/ReportsPage'
import SuperAdminPage from './pages/SuperAdminPage'
import { LayoutDashboard, Scan, FileText, WifiOff, User, ClipboardList, FileBarChart, Settings, Wrench } from 'lucide-react'

// ── Maintenance mode — flip to false to restore the app ──
const MAINTENANCE_MODE = true
const MAINTENANCE_TITLE = 'Maintenance Window'
const MAINTENANCE_MESSAGE = 'Site Under Maintenance - Will resume on 7 December, 00:00 am (6 December, 12:00 midnight)'
const MAINTENANCE_MESSAGE_HI = 'साइट का मेंटेनेंस चल रहा है - 7 दिसंबर, रात 00:00 बजे (6 दिसंबर, रात 12:00 बजे) से पुनः शुरू होगी'

function MaintenanceScreen() {
  // Drop any saved login on this device so nobody lands back inside the app
  // with an old session once maintenance ends.
  useEffect(() => { supabase.auth.signOut({ scope: 'local' }).catch(() => {}) }, [])
  return (
    <div role="dialog" aria-modal="true" aria-labelledby="maintenance-title" style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(15,23,42,0.55)', padding: '1.5rem' }}>
      <div style={{ background: '#fff', borderRadius: 16, padding: '2.5rem 2rem', boxShadow: '0 20px 50px rgba(15,23,42,0.25)', border: '1px solid #e2e8f0', maxWidth: 560, width: '100%', boxSizing: 'border-box', textAlign: 'center' }}>
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1rem' }}>
          <div style={{ width: 56, height: 56, borderRadius: 999, background: '#fffbeb', border: '1px solid #fde68a', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#b45309' }}>
            <Wrench size={26} />
          </div>
        </div>
        <h1 id="maintenance-title" style={{ fontSize: '1.35rem', fontWeight: 800, letterSpacing: '-0.02em', color: '#0f172a', marginBottom: '1rem' }}>{MAINTENANCE_TITLE}</h1>
        <p style={{ color: '#334155', fontSize: '1rem', fontWeight: 600, lineHeight: 1.5, margin: '0 0 0.75rem' }}>{MAINTENANCE_MESSAGE}</p>
        <p lang="hi" style={{ color: '#334155', fontSize: '1rem', fontWeight: 600, lineHeight: 1.6, margin: 0 }}>{MAINTENANCE_MESSAGE_HI}</p>
      </div>
    </div>
  )
}

function AppLayout() {
  const { profile, loading, hasPermission } = useAuth()
  const [isOnline, setIsOnline] = useState(navigator.onLine)
  const navigate = useNavigate()
  const location = useLocation()

  useEffect(() => {
    const online = () => setIsOnline(true)
    const offline = () => setIsOnline(false)
    window.addEventListener('online', online)
    window.addEventListener('offline', offline)
    return () => {
      window.removeEventListener('online', online)
      window.removeEventListener('offline', offline)
    }
  }, [])

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', background: 'var(--bg)' }}>
      <div style={{ textAlign: 'center' }}>
        <div className="spinner" style={{ margin: '0 auto 1rem' }} />
        <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>Loading…</p>
      </div>
    </div>
  )

  if (!profile) return <LoginPage />

  // Build nav items based on permissions
  const navItems = [
    { path: '/', label: 'Home', icon: LayoutDashboard, permission: 'allow_dashboard' },
    { path: '/scan', label: 'Scan', icon: Scan, permission: 'allow_scan' },
    { path: '/records', label: 'Records', icon: FileText, permission: 'allow_records' },
    { path: '/entry', label: 'Entry', icon: ClipboardList, permission: 'allow_gate_entry' },
    { path: '/reports', label: 'Reports', icon: FileBarChart, permission: 'allow_reports' },
    { path: '/profile', label: 'Profile', icon: User },
  ]

  // Filter nav items based on permissions (ASO sees all)
  const visibleNavItems = navItems.filter(item => {
    if (!item.permission) return true // Profile always visible
    if (item.path === '/entry') {
      return hasPermission('allow_gate_entry') || hasPermission('allow_jatha')
    }
    return hasPermission(item.permission)
  })

  const adminNav = profile?.role === ROLES.SUPER_ADMIN ? [{ path: '/superadmin', label: 'ASO', icon: Settings }] : []

  return (
    <div>
      {/* Navbar */}
      <nav className="navbar">
        <div className="navbar-brand">
          <span>Sewadar</span>
        </div>
        {!isOnline && (
          <div className="scanner-pill pill-offline">
            <WifiOff size={12} /> Offline
          </div>
        )}
      </nav>

      {/* Routes */}
      <Routes>
        <Route path="/" element={hasPermission('allow_dashboard') ? <DashboardPage /> : <Navigate to="/profile" replace />} />
        <Route path="/reports" element={hasPermission('allow_reports') ? <ReportsPage /> : <Navigate to="/" replace />} />
        <Route path="/scan" element={hasPermission('allow_scan') ? <ScannerPage isOnline={isOnline} /> : <Navigate to="/" replace />} />
        <Route path="/records" element={hasPermission('allow_records') ? <RecordsPage /> : <Navigate to="/" replace />} />
        <Route path="/entry" element={hasPermission('allow_gate_entry') || hasPermission('allow_jatha') ? <AttendanceEntryPage /> : <Navigate to="/" replace />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/superadmin" element={hasPermission('allow_settings') ? <SuperAdminPage /> : <Navigate to="/" replace />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      {/* Bottom Nav */}
      <nav className="bottom-nav">
        {[...visibleNavItems, ...adminNav].map(({ path, label, icon: Icon }) => (
          <button
            key={path}
            className={`bottom-nav-item ${location.pathname === path ? 'active' : ''}`}
            onClick={() => navigate(path)}
          >
            <Icon size={19} />
            {label}
          </button>
        ))}
      </nav>
    </div>
  )
}

export default function App() {
  if (MAINTENANCE_MODE) return <MaintenanceScreen />
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <AppLayout />
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}
