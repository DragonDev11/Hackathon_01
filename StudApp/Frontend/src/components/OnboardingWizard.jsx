import { useState } from 'react'
import { api } from '../services/api'
import { WeightSumBar } from './WeightSliders'
import { balanceWeightsEvenly, clampSyncedWeights } from './weightUtils'

function makeEvenSemesters(count, examsPerSem, subExamsPerExam, activityCount) {
  const semWeights = balanceWeightsEvenly(Array.from({ length: count }, (_, i) => ({ number: i + 1, weight: 0 })))
  return semWeights.map((sw) => {
    const exams = balanceWeightsEvenly(
      Array.from({ length: examsPerSem }, (_, ei) => ({
        title: `Exam ${ei + 1}`,
        weight: 0,
        subExams: balanceWeightsEvenly(
          Array.from({ length: subExamsPerExam }, (_, si) => ({
            title: si === 0 ? 'Official Exam' : si === 1 ? 'Integrated Exam' : `Sub-Exam ${si + 1}`,
            weight: 0,
            maxScore: 20,
          })),
        ),
      })),
    )
    const defaultNames = ['Participation', 'Behavior', 'Absence', 'Notebook']
    const activities = balanceWeightsEvenly(
      Array.from({ length: activityCount }, (_, ai) => ({
        name: defaultNames[ai] || `Activity ${ai + 1}`,
        inverseScoring: ai >= 1 && ai <= 3,
        maxScore: 5,
        weight: 0,
      })),
    )
    return {
      number: sw.number,
      weight: sw.weight,
      activitiesWeight: 50,
      examsWeight: 50,
      exams,
      activities,
    }
  })
}

export default function OnboardingWizard({ onComplete, onSwitchToLogin, hasExistingAccount }) {
  const [step, setStep] = useState(1)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const currentYear = new Date().getFullYear()
  const [form, setForm] = useState({
    username: '',
    password: '',
    confirmPassword: '',
    name: '',
    familyName: '',
    gender: 'MALE',
    subjectName: '',
    schoolName: '',
    state: '',
    province: '',
    city: '',
    startYear: currentYear,
    endYear: currentYear + 1,
    passingGrade: 10,
  })

  const [semesterCount, setSemesterCount] = useState(2)
  const [examsPerSemester, setExamsPerSemester] = useState(2)
  const [subExamsPerExam, setSubExamsPerExam] = useState(2)
  const [activityCount, setActivityCount] = useState(4)
  const [semesters, setSemesters] = useState(() => makeEvenSemesters(2, 2, 2, 4))

  const policyOk = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^a-zA-Z\d\s]).{8,}$/.test(form.password)

  function rebuildStructure(nextSem, nextExam, nextSub, nextAct) {
    setSemesterCount(nextSem)
    setExamsPerSemester(nextExam)
    setSubExamsPerExam(nextSub)
    setActivityCount(nextAct)
    setSemesters(makeEvenSemesters(nextSem, nextExam, nextSub, nextAct))
  }

  function updateSemesterWeight(idx, value) {
    setSemesters((prev) => clampSyncedWeights(prev, idx, value))
  }

  function updateAllExamWeights(examIdx, value) {
    setSemesters((prev) =>
      prev.map((sem) => ({ ...sem, exams: clampSyncedWeights(sem.exams, examIdx, value) })),
    )
  }

  function updateAllSubExams(subIdx, patch) {
    setSemesters((prev) =>
      prev.map((sem) => ({
        ...sem,
        exams: sem.exams.map((ex) => {
          if (patch.weight !== undefined) {
            return { ...ex, subExams: clampSyncedWeights(ex.subExams, subIdx, patch.weight) }
          }
          return { ...ex, subExams: ex.subExams.map((sub, ui) => (ui === subIdx ? { ...sub, ...patch } : sub)) }
        }),
      })),
    )
  }

  function updateAllActivities(actIdx, patch) {
    setSemesters((prev) =>
      prev.map((sem) => {
        if (patch.weight !== undefined) {
          return { ...sem, activities: clampSyncedWeights(sem.activities, actIdx, patch.weight) }
        }
        return { ...sem, activities: sem.activities.map((a, ai) => (ai === actIdx ? { ...a, ...patch } : a)) }
      }),
    )
  }

  function updateAllSplits(activitiesWeight) {
    const aw = Math.max(0, Math.min(100, Number(activitiesWeight) || 0))
    const ew = Math.round((100 - aw) * 100) / 100
    setSemesters((prev) =>
      prev.map((sem) => ({ ...sem, activitiesWeight: aw, examsWeight: ew })),
    )
  }

  function validateStep() {
    setError('')
    if (step === 1) {
      if (!form.username.trim()) return 'Username is required.'
      if (!policyOk) return 'Password must be 8+ chars with uppercase, lowercase, digit, and special character.'
      if (form.password !== form.confirmPassword) return 'Passwords do not match.'
    }
    if (step === 2) {
      if (!form.name.trim() || !form.familyName.trim()) return 'Name and Family Name are required.'
      if (!form.schoolName.trim()) return 'School name is required.'
      if (Number(form.endYear) !== Number(form.startYear) + 1) return 'School year must span consecutive years.'
    }
    return ''
  }

  function nextStep() {
    const err = validateStep()
    if (err) {
      setError(err)
      return
    }
    setStep((s) => Math.min(4, s + 1))
  }

  async function handleFinish() {
    setError('')
    setSubmitting(true)
    try {
      const res = await api.completeOnboarding({
        username: form.username.trim(),
        password: form.password,
        name: form.name.trim(),
        familyName: form.familyName.trim(),
        gender: form.gender,
        subjectName: form.subjectName.trim(),
        schoolName: form.schoolName.trim(),
        state: form.state.trim(),
        province: form.province.trim(),
        city: form.city.trim(),
        startYear: Number(form.startYear),
        endYear: Number(form.endYear),
        passingGrade: Number(form.passingGrade),
        semesters,
      })
      onComplete(res.professor)
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  const refSem = semesters[0]

  return (
    <div className="onboarding-shell">
      <div className="onboarding-card">
        <div className="onboarding-header">
          <div>
            <h1>Welcome to StudApp</h1>
            <p className="muted-inline">First-time setup — Step {step} of 4</p>
          </div>
          {hasExistingAccount && (
            <button type="button" className="btn btn-sm" onClick={onSwitchToLogin}>
              Back to Sign In
            </button>
          )}
        </div>

        <div className="stepper">
          {['1. Account', '2. Personal & School', '3. Semesters & Exams', '4. Sub-Exams & Activities'].map((label, i) => (
            <div key={label} className={`step-pill ${step === i + 1 ? 'active' : step > i + 1 ? 'done' : ''}`}>
              {label}
            </div>
          ))}
        </div>

        {error && <div className="banner banner-error">{error}</div>}

        {step === 1 && (
          <div className="form-grid">
            <div className="form-field">
              <label>Username</label>
              <input type="text" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} placeholder="prof.alami" />
            </div>
            <div className="form-field">
              <label>Password</label>
              <input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="Min 8 chars, Aa1!" />
            </div>
            <div className="form-field">
              <label>Confirm Password</label>
              <input type="password" value={form.confirmPassword} onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })} />
            </div>
            <div className="form-field">
              <label>Password Policy</label>
              <small className={policyOk ? 'text-success' : 'muted-inline'}>
                {policyOk ? 'Strong password ready.' : '8+ chars, uppercase, lowercase, digit & special character.'}
              </small>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="form-grid">
            <div className="form-field">
              <label>First Name</label>
              <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="form-field">
              <label>Family Name</label>
              <input type="text" value={form.familyName} onChange={(e) => setForm({ ...form, familyName: e.target.value })} />
            </div>
            <div className="form-field">
              <label>Gender</label>
              <select value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}>
                <option value="MALE">Male</option>
                <option value="FEMALE">Female</option>
              </select>
            </div>
            <div className="form-field">
              <label>Subject Taught</label>
              <input type="text" value={form.subjectName} onChange={(e) => setForm({ ...form, subjectName: e.target.value })} placeholder="Technology / Mathematics..." />
            </div>
            <div className="form-field">
              <label>School Name</label>
              <input type="text" value={form.schoolName} onChange={(e) => setForm({ ...form, schoolName: e.target.value })} />
            </div>
            <div className="form-field">
              <label>State / Academy</label>
              <input type="text" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} placeholder="Rabat-Salé-Kénitra" />
            </div>
            <div className="form-field">
              <label>Province</label>
              <input type="text" value={form.province} onChange={(e) => setForm({ ...form, province: e.target.value })} placeholder="Sidi Kacem" />
            </div>
            <div className="form-field">
              <label>City / Municipality</label>
              <input type="text" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
            </div>
            <div className="form-field">
              <label>School Year Start</label>
              <input type="number" value={form.startYear} onChange={(e) => setForm({ ...form, startYear: e.target.value, endYear: Number(e.target.value) + 1 })} />
            </div>
            <div className="form-field">
              <label>School Year End</label>
              <input type="number" value={form.endYear} onChange={(e) => setForm({ ...form, endYear: e.target.value })} />
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="stack">
            <div className="form-grid">
              <div className="form-field">
                <label>Number of Semesters (min 2)</label>
                <input
                  type="number"
                  min={2}
                  max={6}
                  value={semesterCount}
                  onChange={(e) => rebuildStructure(Math.max(2, Number(e.target.value) || 2), examsPerSemester, subExamsPerExam, activityCount)}
                />
              </div>
              <div className="form-field">
                <label>Exams per Semester (min 1)</label>
                <input
                  type="number"
                  min={1}
                  max={6}
                  value={examsPerSemester}
                  onChange={(e) => rebuildStructure(semesterCount, Math.max(1, Number(e.target.value) || 1), subExamsPerExam, activityCount)}
                />
              </div>
              <div className="form-field">
                <label>Passing Grade (/20)</label>
                <input
                  type="number"
                  min={0}
                  max={20}
                  step={0.5}
                  value={form.passingGrade}
                  onChange={(e) => setForm({ ...form, passingGrade: e.target.value })}
                />
              </div>
            </div>

            <div className="sub-card">
              <WeightSumBar
                label="Semester Weights"
                items={semesters}
                onBalance={() => setSemesters((prev) => balanceWeightsEvenly(prev))}
              />
              {semesters.map((sem, idx) => (
                <div className="slider-row" key={sem.number}>
                  <span>Semester {sem.number}</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={1}
                    value={sem.weight}
                    onChange={(e) => updateSemesterWeight(idx, e.target.value)}
                  />
                  <strong>{sem.weight}%</strong>
                </div>
              ))}
            </div>

            {refSem && (
              <div className="sub-card">
                <WeightSumBar
                  label="Semester 1 — Exam Weights (applied across semesters)"
                  items={refSem.exams}
                  onBalance={() =>
                    setSemesters((prev) => prev.map((s) => ({ ...s, exams: balanceWeightsEvenly(s.exams) })))
                  }
                />
                {refSem.exams.map((ex, ei) => (
                  <div className="slider-row" key={ei}>
                    <span>{ex.title}</span>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={1}
                      value={ex.weight}
                      onChange={(e) => updateAllExamWeights(ei, e.target.value)}
                    />
                    <strong>{ex.weight}%</strong>
                  </div>
                ))}
                <div className="slider-row" style={{ marginTop: '0.75rem' }}>
                  <span>Activities vs Exams Split</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={1}
                    value={refSem.activitiesWeight}
                    onChange={(e) => updateAllSplits(e.target.value)}
                  />
                  <strong>{refSem.activitiesWeight}% / {refSem.examsWeight}%</strong>
                </div>
              </div>
            )}
          </div>
        )}

        {step === 4 && refSem && (
          <div className="stack">
            <div className="form-grid">
              <div className="form-field">
                <label>Sub-Exams per Exam (min 1)</label>
                <input
                  type="number"
                  min={1}
                  max={5}
                  value={subExamsPerExam}
                  onChange={(e) => rebuildStructure(semesterCount, examsPerSemester, Math.max(1, Number(e.target.value) || 1), activityCount)}
                />
              </div>
              <div className="form-field">
                <label>Integrated Activities Count</label>
                <input
                  type="number"
                  min={0}
                  max={8}
                  value={activityCount}
                  onChange={(e) => rebuildStructure(semesterCount, examsPerSemester, subExamsPerExam, Math.max(0, Number(e.target.value) || 0))}
                />
              </div>
            </div>

            {refSem.exams[0] && (
              <div className="sub-card">
                <WeightSumBar
                  label="Sub-Exam Weights (per Exam)"
                  items={refSem.exams[0].subExams}
                  onBalance={() =>
                    setSemesters((prev) =>
                      prev.map((s) => ({
                        ...s,
                        exams: s.exams.map((ex) => ({ ...ex, subExams: balanceWeightsEvenly(ex.subExams) })),
                      })),
                    )
                  }
                />
                {refSem.exams[0].subExams.map((sub, ui) => (
                  <div className="slider-row-wide" key={ui}>
                    <input
                      type="text"
                      value={sub.title}
                      onChange={(e) => updateAllSubExams(ui, { title: e.target.value })}
                    />
                    <input
                      type="number"
                      min={1}
                      max={20}
                      style={{ width: '72px' }}
                      value={sub.maxScore}
                      onChange={(e) => updateAllSubExams(ui, { maxScore: Number(e.target.value) })}
                    />
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={sub.weight}
                      onChange={(e) => updateAllSubExams(ui, { weight: e.target.value })}
                    />
                    <strong>{sub.weight}%</strong>
                  </div>
                ))}
              </div>
            )}

            {refSem.activities.length > 0 && (
              <div className="sub-card">
                <WeightSumBar
                  label="Integrated Activity Weights"
                  items={refSem.activities}
                  onBalance={() =>
                    setSemesters((prev) => prev.map((s) => ({ ...s, activities: balanceWeightsEvenly(s.activities) })))
                  }
                />
                {refSem.activities.map((act, ai) => (
                  <div className="slider-row-wide" key={ai}>
                    <input
                      type="text"
                      value={act.name}
                      onChange={(e) => updateAllActivities(ai, { name: e.target.value })}
                    />
                    <label style={{ fontSize: '0.82rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                      <input
                        type="checkbox"
                        checked={act.inverseScoring}
                        onChange={(e) => updateAllActivities(ai, { inverseScoring: e.target.checked })}
                      />
                      Inverse
                    </label>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={act.weight}
                      onChange={(e) => updateAllActivities(ai, { weight: e.target.value })}
                    />
                    <strong>{act.weight}%</strong>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="onboarding-footer">
          <button type="button" className="btn" disabled={step === 1} onClick={() => setStep((s) => s - 1)}>
            Previous
          </button>
          {step < 4 ? (
            <button type="button" className="btn btn-primary" onClick={nextStep}>
              Next Step
            </button>
          ) : (
            <button type="button" className="btn btn-primary" disabled={submitting} onClick={handleFinish}>
              {submitting ? 'Setting up...' : 'Finish Setup'}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
