import { useEffect, useState } from 'react'
import { api } from '../services/api'

function initialsOf(familyName, firstName) {
  return `${(familyName || '?')[0] || ''}${(firstName || '')[0] || ''}`.toUpperCase()
}

export function UserProfilePage({ professorId, onUpdated, onClassesChanged, onNotice }) {
  const [profile, setProfile] = useState(null)
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState({})
  const [newClass, setNewClass] = useState({ name: '', level: '' })
  const [editingClassId, setEditingClassId] = useState(null)
  const [classEditForm, setClassEditForm] = useState({ name: '', level: '' })

  async function refreshProfile() {
    const data = await api.getProfile(professorId)
    setProfile(data)
    return data
  }

  async function handleCreateClass(e) {
    e.preventDefault()
    if (!newClass.name.trim()) return
    try {
      await api.createClass({
        name: newClass.name.trim(),
        level: newClass.level.trim() || null,
        schoolId: profile?.school?.id || null,
      })
      setNewClass({ name: '', level: '' })
      await refreshProfile()
      if (onClassesChanged) await onClassesChanged()
      onNotice({ type: 'success', text: 'Class created.' })
    } catch (err) {
      onNotice({ type: 'error', text: err.message })
    }
  }

  async function handleUpdateClass(c) {
    try {
      await api.updateClass(c.id, {
        name: classEditForm.name.trim(),
        level: classEditForm.level.trim() || null,
        schoolId: c.schoolId || profile?.school?.id || null,
      })
      setEditingClassId(null)
      await refreshProfile()
      if (onClassesChanged) await onClassesChanged()
      onNotice({ type: 'success', text: 'Class updated.' })
    } catch (err) {
      onNotice({ type: 'error', text: err.message })
    }
  }

  async function handleDeleteClass(c) {
    try {
      await api.deleteClass(c.id)
      await refreshProfile()
      if (onClassesChanged) await onClassesChanged()
      onNotice({ type: 'success', text: `Class ${c.name} deleted.` })
    } catch (err) {
      onNotice({ type: 'error', text: err.message })
    }
  }

  useEffect(() => {
    let cancelled = false
    api.getProfile(professorId)
      .then((data) => {
        if (cancelled) return
        setProfile(data)
        setForm({
          name: data.professor?.name || '',
          familyName: data.professor?.familyName || '',
          gender: data.professor?.gender || 'MALE',
          subjectName: data.professor?.subjectName || '',
          schoolName: data.school?.name || '',
          academy: data.school?.academy || '',
          province: data.school?.province || '',
          municipality: data.school?.municipality || '',
          city: data.school?.city || '',
        })
      })
      .catch((err) => {
        if (!cancelled) onNotice({ type: 'error', text: err.message })
      })
    return () => {
      cancelled = true
    }
  }, [professorId, onNotice])

  async function handleSave(e) {
    e.preventDefault()
    if (!profile?.professor?.id) return
    try {
      const updated = await api.updateProfile(profile.professor.id, form)
      setProfile(updated)
      setEditing(false)
      onUpdated(updated.professor)
      onNotice({ type: 'success', text: 'Profile updated.' })
    } catch (err) {
      onNotice({ type: 'error', text: err.message })
    }
  }

  if (!profile) return <div className="card empty-state">Loading teacher profile...</div>

  const { professor, school, classes, totalStudents, currentSchoolYear } = profile

  return (
    <div className="stack">
      <div className="card profile-hero">
        <div className="avatar-lg">{initialsOf(professor.familyName, professor.name)}</div>
        <div style={{ flex: 1 }}>
          <h2 style={{ margin: 0 }}>{professor.familyName} {professor.name}</h2>
          <p className="muted-inline">@{professor.username} · {professor.subjectName || 'No subject set'}</p>
          <div className="meta-pills">
            <span className="badge-neutral">{school?.name || 'No school set'}</span>
            <span className="badge-neutral">{currentSchoolYear || 'No year'}</span>
            <span className="badge-neutral">{classes?.length || 0} Classes</span>
            <span className="badge-neutral">{totalStudents} Active Students</span>
          </div>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setEditing((v) => !v)}>
          {editing ? 'Cancel' : 'Edit Profile'}
        </button>
      </div>

      {editing ? (
        <form className="card form-grid" onSubmit={handleSave}>
          <div className="form-field"><label>First Name</label><input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div className="form-field"><label>Family Name</label><input type="text" value={form.familyName} onChange={(e) => setForm({ ...form, familyName: e.target.value })} /></div>
          <div className="form-field"><label>Gender</label>
            <select value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}>
              <option value="MALE">Male</option><option value="FEMALE">Female</option>
            </select>
          </div>
          <div className="form-field"><label>Subject</label><input type="text" value={form.subjectName} onChange={(e) => setForm({ ...form, subjectName: e.target.value })} /></div>
          <div className="form-field"><label>School</label><input type="text" value={form.schoolName} onChange={(e) => setForm({ ...form, schoolName: e.target.value })} /></div>
          <div className="form-field"><label>State / Academy</label><input type="text" value={form.academy} onChange={(e) => setForm({ ...form, academy: e.target.value })} /></div>
          <div className="form-field"><label>Province</label><input type="text" value={form.province} onChange={(e) => setForm({ ...form, province: e.target.value })} /></div>
          <div className="form-field"><label>City</label><input type="text" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></div>
          <div className="form-field" style={{ justifyContent: 'flex-end' }}><button type="submit" className="btn btn-primary">Save Changes</button></div>
        </form>
      ) : (
        <div className="card form-grid">
          <div><small className="muted-inline">Username</small><div><strong>{professor.username}</strong></div></div>
          <div><small className="muted-inline">Subject</small><div><strong>{professor.subjectName || '-'}</strong></div></div>
          <div><small className="muted-inline">School</small><div><strong>{school?.name || '-'}</strong></div></div>
          <div><small className="muted-inline">Academy / State</small><div><strong>{school?.academy || '-'}</strong></div></div>
          <div><small className="muted-inline">Province</small><div><strong>{school?.province || '-'}</strong></div></div>
          <div><small className="muted-inline">City / Municipality</small><div><strong>{school?.city || school?.municipality || '-'}</strong></div></div>
        </div>
      )}

      <div className="card stack">
        <div className="toolbar">
          <h3 style={{ margin: 0 }}>Classes Taught</h3>
          <form onSubmit={handleCreateClass} className="toolbar-group">
            <input
              type="text"
              placeholder="New class name"
              required
              value={newClass.name}
              onChange={(e) => setNewClass({ ...newClass, name: e.target.value })}
            />
            <input
              type="text"
              placeholder="Level (optional)"
              value={newClass.level}
              onChange={(e) => setNewClass({ ...newClass, level: e.target.value })}
            />
            <button type="submit" className="btn btn-sm btn-primary">+ Add Class</button>
          </form>
        </div>
        {classes?.length ? (
          <div className="mini-grid">
            {classes.map((c) => (
              <div className="sub-card stack" key={c.id} style={{ gap: '0.4rem' }}>
                {editingClassId === c.id ? (
                  <>
                    <input
                      type="text"
                      value={classEditForm.name}
                      onChange={(e) => setClassEditForm({ ...classEditForm, name: e.target.value })}
                    />
                    <input
                      type="text"
                      placeholder="Level"
                      value={classEditForm.level}
                      onChange={(e) => setClassEditForm({ ...classEditForm, level: e.target.value })}
                    />
                    <div className="toolbar-group">
                      <button type="button" className="btn btn-sm btn-primary" onClick={() => handleUpdateClass(c)}>Save</button>
                      <button type="button" className="btn btn-sm" onClick={() => setEditingClassId(null)}>Cancel</button>
                    </div>
                  </>
                ) : (
                  <>
                    <strong>{c.name}</strong>
                    <div className="muted-inline">{c.level || 'Level not set'}</div>
                    <div className="toolbar-group" style={{ justifyContent: 'space-between' }}>
                      <span className="badge-neutral">{c.studentCount} students</span>
                      <div className="toolbar-group">
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => {
                            setEditingClassId(c.id)
                            setClassEditForm({ name: c.name || '', level: c.level || '' })
                          }}
                        >
                          Edit
                        </button>
                        <button type="button" className="btn btn-sm btn-danger" onClick={() => handleDeleteClass(c)}>
                          Delete
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-state">No classes imported yet.</div>
        )}
      </div>
    </div>
  )
}

export function StudentProfilePage({ studentId, semesterId, onBack, onUpdated, onNotice }) {
  const [profile, setProfile] = useState(null)
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState({})

  useEffect(() => {
    if (!studentId) return
    let cancelled = false
    api.getStudentProfile(studentId, semesterId)
      .then((data) => {
        if (cancelled) return
        setProfile(data)
        const s = data.student
        setForm({
          massarCode: s.massarCode || '',
          familyName: s.familyName || '',
          name: s.name || '',
          gender: s.gender || 'MALE',
          birthDate: s.birthDate || '',
          birthPlace: s.birthPlace || '',
          classId: s.classId,
        })
      })
      .catch((err) => {
        if (!cancelled) onNotice({ type: 'error', text: err.message })
      })
    return () => {
      cancelled = true
    }
  }, [studentId, semesterId, onNotice])

  async function handleSave(e) {
    e.preventDefault()
    try {
      await api.updateStudent(studentId, {
        ...form,
        birthDate: form.birthDate || null,
        birthPlace: form.birthPlace || null,
      })
      setEditing(false)
      setProfile(await api.getStudentProfile(studentId, semesterId))
      onUpdated()
      onNotice({ type: 'success', text: 'Student profile updated.' })
    } catch (err) {
      onNotice({ type: 'error', text: err.message })
    }
  }

  if (!profile) return <div className="card empty-state">Loading student profile...</div>

  const { student, currentSemester, semesters, yearlyGpa, yearlyPassed } = profile
  const cur = currentSemester?.result

  return (
    <div className="stack">
      <div className="card profile-hero">
        <div className="avatar-lg">{initialsOf(student.familyName, student.name)}</div>
        <div style={{ flex: 1 }}>
          <h2 style={{ margin: 0 }}>{student.familyName} {student.name}</h2>
          <p className="muted-inline">{student.massarCode} · {student.className} · {student.gender || '-'}</p>
          <div className="meta-pills">
            {student.birthDate && <span className="badge-neutral">Born: {student.birthDate}</span>}
            {student.birthPlace && <span className="badge-neutral">{student.birthPlace}</span>}
            <span className={`badge ${student.archived ? 'badge-warn' : 'badge-pass'}`}>
              {student.archived ? 'ARCHIVED' : 'ACTIVE'}
            </span>
          </div>
        </div>
        <div className="toolbar-group">
          <button type="button" className="btn" onClick={() => setEditing((v) => !v)}>
            {editing ? 'Cancel' : 'Edit'}
          </button>
          <button type="button" className="btn btn-primary" onClick={onBack}>Back</button>
        </div>
      </div>

      {editing && (
        <form className="card form-grid" onSubmit={handleSave}>
          <div className="form-field"><label>Massar Code</label><input type="text" required value={form.massarCode} onChange={(e) => setForm({ ...form, massarCode: e.target.value })} /></div>
          <div className="form-field"><label>Family Name</label><input type="text" required value={form.familyName} onChange={(e) => setForm({ ...form, familyName: e.target.value })} /></div>
          <div className="form-field"><label>First Name</label><input type="text" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div className="form-field"><label>Gender</label>
            <select value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}>
              <option value="MALE">Male</option><option value="FEMALE">Female</option>
            </select>
          </div>
          <div className="form-field"><label>Birth Date</label><input type="date" value={form.birthDate} onChange={(e) => setForm({ ...form, birthDate: e.target.value })} /></div>
          <div className="form-field"><label>Birth Place</label><input type="text" value={form.birthPlace} onChange={(e) => setForm({ ...form, birthPlace: e.target.value })} /></div>
          <div className="form-field" style={{ justifyContent: 'flex-end' }}><button type="submit" className="btn btn-primary">Save</button></div>
        </form>
      )}

      <div className="stats-grid">
        <div className="stat-card"><div className="label">Current Semester GPA</div><div className="value">{cur?.gpa ?? '0.00'}</div></div>
        <div className="stat-card"><div className="label">Class Rank</div><div className="value">{cur?.rank ? `#${cur.rank}` : '-'}</div></div>
        <div className="stat-card"><div className="label">Class Average</div><div className="value">{currentSemester?.classAverage ?? '0.00'}</div></div>
        <div className="stat-card"><div className="label">Activities (IAT)</div><div className="value">{cur?.integratedActivitiesTotal ?? '0.00'}</div></div>
        <div className="stat-card">
          <div className="label">Yearly GPA</div>
          <div className="value">
            {yearlyGpa}{' '}
            <span className={`badge ${yearlyPassed ? 'badge-pass' : 'badge-fail'}`}>{yearlyPassed ? 'PASS' : 'FAIL'}</span>
          </div>
        </div>
      </div>

      {cur && (
        <div className="card stack">
          <h3 style={{ margin: 0 }}>Semester {currentSemester.semesterNumber} Breakdown</h3>
          {(cur.examBreakdowns || []).map((ex) => (
            <div key={ex.examId} className="perf-row">
              <div className="perf-label"><strong>{ex.title}</strong> ({ex.weight}%)</div>
              <div className="progress-track">
                <div className="progress-fill" style={{ width: `${Math.min(100, (Number(ex.examTotal) / 20) * 100)}%` }} />
              </div>
              <strong>{ex.examTotal} / 20</strong>
            </div>
          ))}
          {(cur.activityBreakdowns || []).map((act) => (
            <div key={act.activityId} className="perf-row">
              <div className="perf-label">{act.name} <small className="muted-inline">({act.inverseScoring ? 'inverse' : 'direct'}, {act.weight}%)</small></div>
              <div className="progress-track">
                <div className="progress-fill fill-green" style={{ width: `${Math.min(100, (Number(act.normalizedScore) / Math.max(1, Number(act.maxScore))) * 100)}%` }} />
              </div>
              <strong>{act.normalizedScore} / {act.maxScore}</strong>
            </div>
          ))}
        </div>
      )}

      {semesters?.length > 0 && (
        <div className="card">
          <h3 style={{ marginTop: 0 }}>Performance Across Semesters</h3>
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Semester</th><th>Weight</th><th>Exams</th><th>Activities (IAT)</th><th>GPA</th><th>Class Avg</th><th>Rank</th></tr>
              </thead>
              <tbody>
                {semesters.map((p) => (
                  <tr key={p.semesterId}>
                    <td>Semester {p.semesterNumber}</td>
                    <td>{p.semesterWeight}%</td>
                    <td>{p.result?.examsAggregate ?? '0.00'}</td>
                    <td>{p.result?.integratedActivitiesTotal ?? '0.00'}</td>
                    <td><strong>{p.result?.gpa ?? '0.00'}</strong></td>
                    <td>{p.classAverage}</td>
                    <td>{p.result?.rank ? `#${p.result.rank}` : '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
