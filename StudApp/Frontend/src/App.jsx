import { useCallback, useEffect, useState } from 'react'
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
    document.documentElement.dir = t.dir
    document.documentElement.lang = lang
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
      <div className="auth-wrap">
        <div className="card">
          <h2>{t.signIn}</h2>
          {notice && <div className={`banner banner-${notice.type}`}>{notice.text}</div>}
          <form onSubmit={handleLogin} className="stack" style={{ marginTop: '1rem' }}>
            <input type="text" placeholder={t.username} required value={loginForm.username} onChange={(e) => setLoginForm({ ...loginForm, username: e.target.value })} />
            <input type="password" placeholder={t.password} required value={loginForm.password} onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })} />
            <div className="toolbar-group">
              <button type="submit" className="btn btn-primary">{t.signIn}</button>
              <button type="button" className="btn" onClick={() => setTab('dashboard')}>Continue</button>
              <button type="button" className="btn btn-sm" onClick={() => setShowOnboarding(true)}>New Account Wizard</button>
            </div>
          </form>
        </div>
      </div>
    )
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <h1>{t.appTitle}</h1>
          <span>{t.subtitle}</span>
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
          <button type="button" className="btn btn-sm" onClick={() => setTab('profile')}>
            {professor ? `${professor.familyName} ${professor.name}` : 'Profile'}
          </button>
          {professor ? (
            <button type="button" className="btn btn-sm" onClick={() => setProfessor(null)}>{t.logout}</button>
          ) : (
            <button type="button" className="btn btn-sm btn-primary" onClick={() => setTab('login')}>{t.signIn}</button>
          )}
        </div>
      </header>

      <nav className="nav-tabs">
        {[
          ['dashboard', t.navDashboard],
          ['students', t.navStudents],
          ['grades', t.navGrades],
          ['semesters', 'Semesters & Weights'],
          ['excel', t.navExcel],
          ['profile', 'User Profile'],
          ['settings', t.navSettings],
        ].map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={`tab-btn ${tab === id || (id === 'students' && tab === 'student-profile') ? 'active' : ''}`}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </nav>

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
  )
}
