import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import GradesPage from './components/GradesPage'
import OnboardingWizard from './components/OnboardingWizard'
import { StudentProfilePage, UserProfilePage } from './components/ProfilePages'
import SemestersPage from './components/SemestersPage'
import { translations } from './i18n/translations'
import { api } from './services/api'

const EMPTY_STUDENT = {
  massarCode: '',
  familyName: '',
  name: '',
  gender: 'MALE',
  birthDate: '',
  birthPlace: '',
}

function MiniProfileCard({ student, variant, onOpen }) {
  const initials = `${(student.familyName || '?')[0] || ''}${(student.firstName || '')[0] || ''}`.toUpperCase()
  return (
    <button type="button" className={`mini-profile ${variant}`} onClick={() => onOpen(student.studentId)}>
      <div className="avatar-sm">{initials}</div>
      <div className="mini-info">
        <div className="mini-name">{student.fullName}</div>
        <div className="mini-meta">{student.massarCode} · Rank #{student.rank}</div>
      </div>
      <div className="mini-score">
        <strong>{student.gpa}</strong>
        <small>/20</small>
      </div>
    </button>
  )
}

export default function App() {
  const [lang, setLang] = useState('en')
  const t = translations[lang]

  const [tab, setTab] = useState('dashboard')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [professor, setProfessor] = useState(null)
  const [authInitialized, setAuthInitialized] = useState(true)
  const [showOnboarding, setShowOnboarding] = useState(false)
  const [offline, setOffline] = useState(false)
  const [notice, setNotice] = useState(null)

  const [classes, setClasses] = useState([])
  const [years, setYears] = useState([])
  const [selectedClassId, setSelectedClassId] = useState('')
  const [selectedSemesterId, setSelectedSemesterId] = useState('')
  const [selectedStudentId, setSelectedStudentId] = useState(null)

  const [students, setStudents] = useState([])
  const [search, setSearch] = useState('')
  const [showArchived, setShowArchived] = useState(false)
  const [studentForm, setStudentForm] = useState(EMPTY_STUDENT)
  const [editingStudentId, setEditingStudentId] = useState(null)
  const [showStudentForm, setShowStudentForm] = useState(false)

  const [stats, setStats] = useState(null)
  const [exams, setExams] = useState([])
  const [activities, setActivities] = useState([])
  const [grades, setGrades] = useState([])

  const [config, setConfig] = useState(null)
  const [excelFile, setExcelFile] = useState(null)
  const [previewData, setPreviewData] = useState(null)

  const [loginForm, setLoginForm] = useState({ username: '', password: '' })

  useEffect(() => {
    const root = document.documentElement
    const previousDir = root.dir
    const previousLang = root.lang
    root.dir = t.dir
    root.lang = lang
    return () => {
      root.dir = previousDir
      root.lang = previousLang
    }
  }, [lang, t.dir])

  const loadBootstrap = useCallback(async () => {
    try {
      const [status, cls, yrs, cfg] = await Promise.all([
        api.authStatus(),
        api.listClasses(),
        api.listYears(),
        api.getGradingConfig(),
      ])
      setOffline(false)
      setAuthInitialized(Boolean(status?.initialized))
      if (!status?.initialized) setShowOnboarding(true)
      setClasses(cls)
      setYears(yrs)
      setConfig(cfg)
      setSelectedClassId((prev) => prev || (cls.length > 0 ? String(cls[0].id) : ''))
      const firstSem = yrs.flatMap((y) => y.semesters || [])[0]
      setSelectedSemesterId((prev) => prev || (firstSem ? String(firstSem.id) : ''))
    } catch {
      setOffline(true)
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    Promise.all([
      api.authStatus(),
      api.listClasses(),
      api.listYears(),
      api.getGradingConfig(),
    ])
      .then(([status, cls, yrs, cfg]) => {
        if (cancelled) return
        setOffline(false)
        setAuthInitialized(Boolean(status?.initialized))
        if (!status?.initialized) setShowOnboarding(true)
        setClasses(cls)
        setYears(yrs)
        setConfig(cfg)
        setSelectedClassId((prev) => prev || (cls.length > 0 ? String(cls[0].id) : ''))
        const firstSem = yrs.flatMap((y) => y.semesters || [])[0]
        setSelectedSemesterId((prev) => prev || (firstSem ? String(firstSem.id) : ''))
      })
      .catch(() => {
        if (!cancelled) setOffline(true)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const loadClassData = useCallback(async () => {
    if (!selectedClassId) return
    try {
      const [list, gr, st, ex, ac] = await Promise.all([
        api.listStudents({ classId: selectedClassId, includeArchived: showArchived, search }),
        api.listGradesForClass(selectedClassId),
        selectedSemesterId ? api.getClassStatistics(selectedClassId, selectedSemesterId) : Promise.resolve(null),
        selectedSemesterId ? api.listExams(selectedSemesterId) : Promise.resolve([]),
        selectedSemesterId ? api.listActivities(selectedSemesterId) : Promise.resolve([]),
      ])
      setStudents(list)
      setGrades(gr)
      setStats(st)
      setExams(ex)
      setActivities(ac)
    } catch (err) {
      setNotice({ type: 'error', text: err.message })
    }
  }, [selectedClassId, selectedSemesterId, showArchived, search])

  useEffect(() => {
    if (offline || !selectedClassId) return
    let cancelled = false
    Promise.all([
      api.listStudents({ classId: selectedClassId, includeArchived: showArchived, search }),
      api.listGradesForClass(selectedClassId),
      selectedSemesterId ? api.getClassStatistics(selectedClassId, selectedSemesterId) : Promise.resolve(null),
      selectedSemesterId ? api.listExams(selectedSemesterId) : Promise.resolve([]),
      selectedSemesterId ? api.listActivities(selectedSemesterId) : Promise.resolve([]),
    ])
      .then(([list, gr, st, ex, ac]) => {
        if (cancelled) return
        setStudents(list)
        setGrades(gr)
        setStats(st)
        setExams(ex)
        setActivities(ac)
      })
      .catch((err) => {
        if (!cancelled) setNotice({ type: 'error', text: err.message })
      })
    return () => {
      cancelled = true
    }
  }, [offline, selectedClassId, selectedSemesterId, showArchived, search])

  const semesters = years.flatMap((y) =>
    (y.semesters || []).map((s) => ({ ...s, label: `${y.startYear}/${y.endYear} — S${s.number}` })),
  )

  const stableNotice = useCallback((msg) => setNotice(msg), [])

  function openStudentProfile(id) {
    setSelectedStudentId(id)
    setTab('student-profile')
  }

  async function handleLogin(e) {
    e.preventDefault()
    setNotice(null)
    try {
      const res = await api.login(loginForm)
      if (res.authenticated) {
        setProfessor(res.professor)
        await loadBootstrap()
      } else {
        setNotice({ type: 'error', text: res.message })
      }
    } catch (err) {
      setNotice({ type: 'error', text: err.message })
    }
  }

  async function handleSaveStudent(e) {
    e.preventDefault()
    setNotice(null)
    const payload = {
      massarCode: studentForm.massarCode.trim(),
      familyName: studentForm.familyName.trim(),
      name: studentForm.name.trim(),
      gender: studentForm.gender || null,
      birthDate: studentForm.birthDate ? studentForm.birthDate : null,
      birthPlace: studentForm.birthPlace?.trim() ? studentForm.birthPlace.trim() : null,
      archived: editingStudentId ? Boolean(studentForm.archived) : false,
      classId: Number(selectedClassId),
    }
    try {
      if (editingStudentId) {
        await api.updateStudent(editingStudentId, payload)
      } else {
        await api.createStudent(payload)
      }
      setStudentForm(EMPTY_STUDENT)
      setEditingStudentId(null)
      setShowStudentForm(false)
      setNotice({ type: 'success', text: t.saved })
      await loadClassData()
    } catch (err) {
      setNotice({ type: 'error', text: err.message })
    }
  }

  function startEditStudent(s) {
    setEditingStudentId(s.id)
    setStudentForm({
      massarCode: s.massarCode || '',
      familyName: s.familyName || '',
      name: s.name || '',
      gender: s.gender || 'MALE',
      birthDate: s.birthDate || '',
      birthPlace: s.birthPlace || '',
      archived: Boolean(s.archived),
    })
    setShowStudentForm(true)
  }

  async function handleArchiveToggle(student) {
    try {
      await api.archiveStudent(student.id, !student.archived)
      await loadClassData()
    } catch (err) {
      setNotice({ type: 'error', text: err.message })
    }
  }

  async function handleDeleteStudent(student) {
    try {
      await api.deleteStudent(student.id)
      await loadClassData()
    } catch (err) {
      setNotice({ type: 'error', text: err.message })
    }
  }

  async function handlePreviewExcel() {
    if (!excelFile) return
    setNotice(null)
    try {
      setPreviewData(await api.previewExcelImport(excelFile))
    } catch (err) {
      setNotice({ type: 'error', text: err.message })
    }
  }

  async function handleConfirmExcel() {
    if (!previewData) return
    try {
      const summary = await api.confirmExcelImport(previewData)
      setNotice({
        type: 'success',
        text: `Imported ${summary.importedStudents} students across ${summary.createdClasses} new classes (${summary.skippedDuplicates} duplicates skipped).`,
      })
      setPreviewData(null)
      await loadBootstrap()
      await loadClassData()
    } catch (err) {
      setNotice({ type: 'error', text: err.message })
    }
  }

  async function handleSaveConfig(e) {
    e.preventDefault()
    try {
      const updated = await api.updateGradingConfig(config)
      setConfig(updated)
      setNotice({ type: 'success', text: t.saved })
      await loadClassData()
    } catch (err) {
      setNotice({ type: 'error', text: err.message })
    }
  }

  if (!offline && (showOnboarding || (!authInitialized && !professor))) {
    return (
      <OnboardingWizard
        hasExistingAccount={authInitialized}
        onSwitchToLogin={() => setShowOnboarding(false)}
        onComplete={async (prof) => {
          setProfessor(prof)
          setAuthInitialized(true)
          setShowOnboarding(false)
          await loadBootstrap()
        }}
      />
    )
  }

  if (!offline && authInitialized && !professor && tab === 'login') {
    return (
      <main className="auth-split">
        <section aria-label="Workspace Overview" className="auth-showcase">
          <div aria-hidden="true" className="sidebar-bg-layer bg-geometric-grid" />
          <div aria-hidden="true" className="sidebar-bg-layer bg-emerald-ambient" />

          <header className="auth-showcase-header">
            <div className="sidebar-logo-row">
              <div className="brand-icon-box">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
                  <path d="M6 12v5c3 3 9 3 12 0v-5" />
                </svg>
              </div>
              <span style={{ fontFamily: 'var(--font-display)', fontSize: '1.25rem', fontWeight: 700, color: 'var(--dark-on-surface)' }}>
                {t.appTitle}
              </span>
            </div>
            <span className="workspace-pill">Teacher Workspace</span>
          </header>

          <div className="auth-showcase-body">
            <div>
              <h1>Less Excel. More Teaching.</h1>
              <p style={{ marginTop: '0.85rem' }}>
                {t.subtitle}
              </p>
            </div>

            <article className="auth-preview-card">
              <div className="auth-preview-row">
                <span>Massar Gradebook Sync</span>
                <span style={{ color: 'var(--dark-primary)', fontWeight: 600 }}>Ready</span>
              </div>
              <div className="auth-preview-metrics">
                <div className="auth-preview-metric">
                  <span>Class Average</span>
                  <strong>14.25</strong>
                </div>
                <div className="auth-preview-metric">
                  <span>Pass Rate</span>
                  <strong>91%</strong>
                </div>
                <div className="auth-preview-metric">
                  <span>Normalized</span>
                  <strong>/20</strong>
                </div>
              </div>
            </article>
          </div>

          <footer className="auth-showcase-footer">
            {t.appTitle} · Automated Grading &amp; Massar Integration
          </footer>
        </section>

        <section className="auth-panel">
          <div className="auth-wrap">
            <div className="card">
              <h2 style={{ marginTop: 0 }}>{t.signIn}</h2>
              {notice && <div className={`banner banner-${notice.type}`}>{notice.text}</div>}
              <form onSubmit={handleLogin} className="stack" style={{ marginTop: '1rem' }}>
                <div className="form-field">
                  <label htmlFor="login-username">{t.username}</label>
                  <input id="login-username" type="text" placeholder={t.username} required value={loginForm.username} onChange={(e) => setLoginForm({ ...loginForm, username: e.target.value })} />
                </div>
                <div className="form-field">
                  <label htmlFor="login-password">{t.password}</label>
                  <input id="login-password" type="password" placeholder={t.password} required value={loginForm.password} onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })} />
                </div>
                <div className="toolbar-group" style={{ marginTop: '0.25rem' }}>
                  <button type="submit" className="btn btn-primary">{t.signIn}</button>
                  <button type="button" className="btn" onClick={() => setTab('dashboard')}>Continue</button>
                  <button type="button" className="btn btn-sm" onClick={() => setShowOnboarding(true)}>New Account Wizard</button>
                </div>
              </form>
            </div>
          </div>
        </section>
      </main>
    )
  }

  const navItems = [
    {
      id: 'dashboard',
      label: t.navDashboard,
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect width="7" height="9" x="3" y="3" rx="1" />
          <rect width="7" height="5" x="14" y="3" rx="1" />
          <rect width="7" height="9" x="14" y="12" rx="1" />
          <rect width="7" height="5" x="3" y="16" rx="1" />
        </svg>
      ),
    },
    {
      id: 'students',
      label: t.navStudents,
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      ),
    },
    {
      id: 'grades',
      label: t.navGrades,
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 3v18" />
          <rect width="18" height="18" x="3" y="3" rx="2" />
          <path d="M3 9h18" />
          <path d="M3 15h18" />
        </svg>
      ),
    },
    {
      id: 'semesters',
      label: 'Semesters & Weights',
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <line x1="4" x2="20" y1="21" y2="21" />
          <line x1="4" x2="20" y1="14" y2="14" />
          <line x1="4" x2="20" y1="7" y2="7" />
          <circle cx="9" cy="7" r="2" />
          <circle cx="15" cy="14" r="2" />
          <circle cx="11" cy="21" r="2" />
        </svg>
      ),
    },
    {
      id: 'excel',
      label: t.navExcel,
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="m17 14 4-4-4-4" />
          <path d="M21 10H3" />
          <path d="m7 20-4-4 4-4" />
          <path d="M3 16h18" />
        </svg>
      ),
    },
    {
      id: 'profile',
      label: 'User Profile',
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="8" r="4" />
          <path d="M20 21a8 8 0 0 0-16 0" />
        </svg>
      ),
    },
    {
      id: 'settings',
      label: t.navSettings,
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
        </svg>
      ),
    },
  ]

  const activeNav = navItems.find((item) => item.id === tab || (item.id === 'students' && tab === 'student-profile'))
  const selectedClassName = classes.find((c) => String(c.id) === String(selectedClassId))?.name
  const professorDisplayName = professor ? `${professor.familyName} ${professor.name}` : 'Teacher'
  const professorInitials = professor
    ? `${(professor.familyName || '?')[0] || ''}${(professor.name || '')[0] || ''}`.toUpperCase()
    : 'PR'

  return (
    <div className="app-shell">
      <div
        className={`sidebar-backdrop ${sidebarOpen ? 'open' : ''}`}
        onClick={() => setSidebarOpen(false)}
        aria-hidden="true"
      />

      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`} aria-label="Workspace Navigation">
        <div aria-hidden="true" className="sidebar-bg-layer bg-geometric-grid" />
        <div aria-hidden="true" className="sidebar-bg-layer bg-emerald-ambient" />

        <div className="sidebar-inner">
          <div className="sidebar-brand-row">
            <div className="sidebar-brand">
              <div className="sidebar-logo-row">
                <div className="brand-icon-box">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
                    <path d="M6 12v5c3 3 9 3 12 0v-5" />
                  </svg>
                </div>
                <h1>{t.appTitle}</h1>
              </div>
              <span className="workspace-pill">Teacher Workspace</span>
              <span className="sidebar-subtitle">{t.subtitle}</span>
              <Link to="/dashboard" className="sidebar-subtitle">
                Return to MassarAI
              </Link>
            </div>

            <button
              type="button"
              className="sidebar-close-btn"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close navigation"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M18 6 6 18" />
                <path d="m6 6 12 12" />
              </svg>
            </button>
          </div>

          <nav className="sidebar-nav" aria-label="Workspace sections">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`nav-item ${tab === item.id || (item.id === 'students' && tab === 'student-profile') ? 'active' : ''}`}
                onClick={() => {
                  setTab(item.id)
                  setSidebarOpen(false)
                }}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </nav>
        </div>

        <footer className="sidebar-footer">
          <button type="button" className="sidebar-user-btn" onClick={() => { setTab('profile'); setSidebarOpen(false) }}>
            <div className="sidebar-avatar">{professorInitials}</div>
            <div className="sidebar-user-meta">
              <span className="sidebar-user-name">{professorDisplayName}</span>
              <span className="sidebar-user-role">{professor ? 'Profile & Settings' : 'Guest Session'}</span>
            </div>
          </button>

          {professor ? (
            <button
              type="button"
              className="sidebar-action-icon"
              onClick={() => setProfessor(null)}
              aria-label={t.logout}
              title={t.logout}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" x2="9" y1="12" y2="12" />
              </svg>
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-sm btn-primary"
              onClick={() => { setTab('login'); setSidebarOpen(false) }}
            >
              {t.signIn}
            </button>
          )}
        </footer>
      </aside>

      <div className="main-column">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="4" x2="20" y1="12" y2="12" />
                <line x1="4" x2="20" y1="6" y2="6" />
                <line x1="4" x2="20" y1="18" y2="18" />
              </svg>
            </button>
            <div className="topbar-breadcrumb">
              <span className="topbar-eyebrow">
                Workspace{selectedClassName ? ` / ${selectedClassName}` : ''}
              </span>
              <h2 className="topbar-title">{activeNav?.label || 'Student Profile'}</h2>
            </div>
          </div>

          <div className="topbar-controls">
            <select aria-label={t.classLabel} value={selectedClassId} onChange={(e) => setSelectedClassId(e.target.value)}>
              {classes.length === 0 && <option value="">{t.classLabel}</option>}
              {classes.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            <select aria-label={t.semesterLabel} value={selectedSemesterId} onChange={(e) => setSelectedSemesterId(e.target.value)}>
              {semesters.length === 0 && <option value="">{t.semesterLabel}</option>}
              {semesters.map((s) => (
                <option key={s.id} value={s.id}>{s.label}</option>
              ))}
            </select>
            <select aria-label="Language" value={lang} onChange={(e) => setLang(e.target.value)}>
              <option value="en">EN</option>
              <option value="fr">FR</option>
              <option value="ar">العربية</option>
            </select>
          </div>
        </header>

        <main className="main-content">
          {offline && <div className="banner banner-warn">{t.backendOffline}</div>}
          {notice && (
            <div className={`banner banner-${notice.type}`} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>{notice.text}</span>
              <button type="button" className="tiny-clear" onClick={() => setNotice(null)}>×</button>
            </div>
          )}

        {tab === 'dashboard' && (
          <>
            <div className="stats-grid">
              <div className="stat-card"><div className="label">{t.totalStudents}</div><div className="value">{stats?.totalActiveStudents ?? 0}</div></div>
              <div className="stat-card"><div className="label">{t.classAverage}</div><div className="value">{stats?.classAverage ?? '0.00'}</div></div>
              <div className="stat-card"><div className="label">{t.passRate}</div><div className="value">{stats ? `${stats.passRate}%` : '0%'}</div></div>
              <div className="stat-card"><div className="label">{t.highestGpa}</div><div className="value">{stats?.highestGpa ?? '0.00'}</div></div>
              <div className="stat-card"><div className="label">{t.lowestGpa}</div><div className="value">{stats?.lowestGpa ?? '0.00'}</div></div>
            </div>

            {stats?.rankings?.length > 0 && (
              <div className="two-col">
                <div className="card stack">
                  <h3 style={{ margin: 0, color: 'var(--success)' }}>Top 3 Students</h3>
                  {(stats.topStudents || []).map((s) => (
                    <MiniProfileCard key={`top-${s.studentId}`} student={s} variant="top" onOpen={openStudentProfile} />
                  ))}
                </div>
                <div className="card stack">
                  <h3 style={{ margin: 0, color: 'var(--danger)' }}>Most Struggling 3 Students</h3>
                  {(stats.strugglingStudents || []).map((s) => (
                    <MiniProfileCard key={`low-${s.studentId}`} student={s} variant="struggling" onOpen={openStudentProfile} />
                  ))}
                </div>
              </div>
            )}

            <div className="card">
              <div className="table-wrap">
                {stats?.rankings?.length ? (
                  <table>
                    <thead>
                      <tr>
                        <th>{t.rank}</th>
                        <th>{t.massarCode}</th>
                        <th>Student</th>
                        <th>Exams</th>
                        <th>{t.activitiesTotal}</th>
                        <th>{t.gpa}</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {stats.rankings.map((r) => (
                        <tr key={r.studentId}>
                          <td>{r.rank}</td>
                          <td>{r.massarCode}</td>
                          <td>
                            <button type="button" className="link-btn" onClick={() => openStudentProfile(r.studentId)}>
                              {r.fullName}
                            </button>
                          </td>
                          <td>{r.examsAggregate}</td>
                          <td>{r.integratedActivitiesTotal}</td>
                          <td><strong>{r.gpa}</strong></td>
                          <td>
                            <span className={`badge ${r.passed ? 'badge-pass' : 'badge-fail'}`}>
                              {r.passed ? 'PASS' : 'FAIL'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <div className="empty-state">{t.noData}</div>
                )}
              </div>
            </div>
          </>
        )}

        {tab === 'students' && (
          <div className="card">
            <div className="toolbar">
              <div className="toolbar-group">
                <input type="text" placeholder={t.searchPlaceholder} value={search} onChange={(e) => setSearch(e.target.value)} />
                <label style={{ display: 'flex', gap: '0.35rem', alignItems: 'center', fontSize: '0.88rem' }}>
                  <input type="checkbox" checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)} />
                  {t.showArchived}
                </label>
              </div>
              <button
                type="button"
                className="btn btn-primary"
                disabled={!selectedClassId}
                onClick={() => {
                  setEditingStudentId(null)
                  setStudentForm(EMPTY_STUDENT)
                  setShowStudentForm((v) => !v)
                }}
              >
                {t.addStudent}
              </button>
            </div>

            {showStudentForm && (
              <form onSubmit={handleSaveStudent} className="form-grid" style={{ marginBottom: '1rem', paddingBottom: '1rem', borderBottom: '1px solid var(--border)' }}>
                <input type="text" placeholder={t.massarCode} required value={studentForm.massarCode} onChange={(e) => setStudentForm({ ...studentForm, massarCode: e.target.value })} />
                <input type="text" placeholder={t.familyName} required value={studentForm.familyName} onChange={(e) => setStudentForm({ ...studentForm, familyName: e.target.value })} />
                <input type="text" placeholder={t.firstName} required value={studentForm.name} onChange={(e) => setStudentForm({ ...studentForm, name: e.target.value })} />
                <select value={studentForm.gender} onChange={(e) => setStudentForm({ ...studentForm, gender: e.target.value })}>
                  <option value="MALE">MALE</option>
                  <option value="FEMALE">FEMALE</option>
                </select>
                <input type="date" value={studentForm.birthDate} onChange={(e) => setStudentForm({ ...studentForm, birthDate: e.target.value })} />
                <input type="text" placeholder={t.birthPlace} value={studentForm.birthPlace} onChange={(e) => setStudentForm({ ...studentForm, birthPlace: e.target.value })} />
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button type="submit" className="btn btn-primary">{editingStudentId ? 'Update' : t.save}</button>
                  <button type="button" className="btn" onClick={() => { setShowStudentForm(false); setEditingStudentId(null) }}>{t.cancel}</button>
                </div>
              </form>
            )}

            <div className="table-wrap">
              {students.length ? (
                <table>
                  <thead>
                    <tr>
                      <th>{t.massarCode}</th>
                      <th>{t.familyName}</th>
                      <th>{t.firstName}</th>
                      <th>{t.gender}</th>
                      <th>{t.birthDate}</th>
                      <th>{t.actions}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {students.map((s) => (
                      <tr key={s.id} style={{ opacity: s.archived ? 0.55 : 1 }}>
                        <td>{s.massarCode}</td>
                        <td>
                          <button type="button" className="link-btn" onClick={() => openStudentProfile(s.id)}>
                            {s.familyName}
                          </button>
                        </td>
                        <td>{s.name}</td>
                        <td>{s.gender || '-'}</td>
                        <td>{s.birthDate || '-'}</td>
                        <td style={{ display: 'flex', gap: '0.4rem' }}>
                          <button type="button" className="btn btn-sm" onClick={() => openStudentProfile(s.id)}>Profile</button>
                          <button type="button" className="btn btn-sm" onClick={() => startEditStudent(s)}>Edit</button>
                          <button type="button" className="btn btn-sm" onClick={() => handleArchiveToggle(s)}>
                            {s.archived ? t.restore : t.archive}
                          </button>
                          <button type="button" className="btn btn-sm btn-danger" onClick={() => handleDeleteStudent(s)}>
                            {t.delete}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div className="empty-state">{t.noData}</div>
              )}
            </div>
          </div>
        )}

        {tab === 'student-profile' && (
          <StudentProfilePage
            studentId={selectedStudentId}
            semesterId={selectedSemesterId}
            onBack={() => setTab('students')}
            onUpdated={loadClassData}
            onNotice={stableNotice}
          />
        )}

        {tab === 'grades' && (
          <GradesPage
            classes={classes}
            selectedClassId={selectedClassId}
            onSelectClass={setSelectedClassId}
            semesters={semesters}
            selectedSemesterId={selectedSemesterId}
            onSelectSemester={setSelectedSemesterId}
            students={students}
            exams={exams}
            activities={activities}
            grades={grades}
            stats={stats}
            onRefresh={loadClassData}
            onNotice={stableNotice}
            onOpenStudentProfile={openStudentProfile}
          />
        )}

        {tab === 'semesters' && (
          <SemestersPage
            years={years}
            selectedSemesterId={selectedSemesterId}
            onSelectSemester={setSelectedSemesterId}
            onRefresh={async () => {
              await loadBootstrap()
              await loadClassData()
            }}
            onNotice={stableNotice}
          />
        )}

        {tab === 'profile' && (
          <UserProfilePage
            professorId={professor?.id}
            onUpdated={setProfessor}
            onClassesChanged={loadBootstrap}
            onNotice={stableNotice}
          />
        )}

        {tab === 'excel' && (
          <div className="card stack">
            <div>
              <h3>{t.uploadLabel}</h3>
              <div className="toolbar-group">
                <input type="file" accept=".xlsx,.xls,.xlsm" onChange={(e) => setExcelFile(e.target.files?.[0] || null)} />
                <button type="button" className="btn btn-primary" disabled={!excelFile || offline} onClick={handlePreviewExcel}>
                  {t.previewImport}
                </button>
                {previewData && (
                  <button type="button" className="btn btn-primary" onClick={handleConfirmExcel}>
                    {t.confirmImport} ({previewData.totalStudents})
                  </button>
                )}
              </div>
            </div>
            {previewData && (
              <div className="table-wrap">
                <p><strong>{previewData.sourceFile}</strong> — {previewData.totalStudents} students, {previewData.totalIssues} issues</p>
                <table>
                  <thead><tr><th>Class</th><th>Students</th><th>Issues</th></tr></thead>
                  <tbody>
                    {(previewData.classes || []).map((c) => (
                      <tr key={c.sheetName}><td>{c.sheetName}</td><td>{c.students.length}</td><td>{c.issues.length}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <hr style={{ border: 'none', borderTop: '1px solid var(--border)', width: '100%' }} />
            <div>
              <a
                className="btn btn-primary"
                href={selectedClassId && selectedSemesterId ? api.exportExcelUrl(selectedClassId, selectedSemesterId) : '#'}
                style={{ textDecoration: 'none', display: 'inline-block', opacity: selectedClassId && selectedSemesterId ? 1 : 0.5 }}
              >
                {t.exportMassar}
              </a>
            </div>
          </div>
        )}

        {tab === 'settings' && config && (
          <div className="card">
            <h3>{t.formulaTitle}</h3>
            <form onSubmit={handleSaveConfig} className="form-grid">
              {[
                ['activityWeight', 'Default Activities Weight (%)'],
                ['examWeightPercent', 'Default Exams Weight (%)'],
                ['activityMaxScore', t.activityMaxScore],
                ['examMaxScore', t.examMaxScore],
                ['officialExamWeight', t.officialExamWeight],
                ['integratedExamWeight', t.integratedExamWeight],
                ['passingGrade', t.passingGrade],
              ].map(([key, label]) => (
                <div className="form-field" key={key}>
                  <label htmlFor={key}>{label}</label>
                  <input
                    id={key}
                    type="number"
                    step="0.05"
                    value={config[key] ?? ''}
                    onChange={(e) => setConfig({ ...config, [key]: e.target.value })}
                  />
                </div>
              ))}
              <div className="form-field" style={{ justifyContent: 'flex-end' }}>
                <button type="submit" className="btn btn-primary">{t.save}</button>
              </div>
            </form>
          </div>
        )}
      </main>
      </div>
    </div>
  )
}
