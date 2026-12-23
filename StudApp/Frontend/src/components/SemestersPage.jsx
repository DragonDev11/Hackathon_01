import { useEffect, useState } from 'react'
import { api } from '../services/api'
import { WeightSumBar } from './WeightSliders'
import { balanceWeightsEvenly, clampSyncedWeights } from './weightUtils'

function toSemesterDrafts(year) {
  return (year?.semesters || []).map((s) => ({
    id: s.id,
    number: s.number,
    weight: Number(s.weight) || 0,
    gradeCount: s.gradeCount || 0,
  }))
}

function toActiveDraft(semester) {
  if (!semester) return null
  return {
    id: semester.id,
    number: semester.number,
    activitiesWeight: Number(semester.activitiesWeight) || 50,
    examsWeight: Number(semester.examsWeight) || 50,
    exams: (semester.exams || []).map((ex) => ({
      id: ex.id,
      number: ex.number,
      title: ex.title || `Exam ${ex.number}`,
      weight: Number(ex.weight) || 0,
      gradeCount: ex.gradeCount || 0,
      subExams: (ex.subExams || []).map((sub) => ({
        id: sub.id,
        number: sub.number,
        title: sub.title,
        weight: Number(sub.weight) || 0,
        maxScore: Number(sub.maxScore) || 20,
        gradeCount: sub.gradeCount || 0,
      })),
    })),
    activities: (semester.activities || []).map((act) => ({
      id: act.id,
      number: act.number,
      activityTypeId: act.activityTypeId,
      activityTypeName: act.activityTypeName,
      inverseScoring: Boolean(act.inverseScoring),
      weight: Number(act.weight) || 0,
      maxScore: Number(act.maxScore) || 5,
      gradeCount: act.gradeCount || 0,
    })),
  }
}

export default function SemestersPage({ years, selectedSemesterId, onSelectSemester, onRefresh, onNotice }) {
  const [newYearStart, setNewYearStart] = useState(new Date().getFullYear())
  const [semesterDraftsOverride, setSemesterDraftsOverride] = useState(null)
  const [activeDraftOverride, setActiveDraftOverride] = useState(null)
  const [activityTypes, setActivityTypes] = useState([])
  const [newActivityName, setNewActivityName] = useState('')
  const [newActivityInverse, setNewActivityInverse] = useState(false)
  const [selectedActivityTypeId, setSelectedActivityTypeId] = useState('')

  const activeYear = years.find((y) => (y.semesters || []).some((s) => String(s.id) === String(selectedSemesterId))) || years[0]
  const activeSemester = activeYear?.semesters?.find((s) => String(s.id) === String(selectedSemesterId)) || activeYear?.semesters?.[0]

  const semesterDrafts = semesterDraftsOverride?.yearId === activeYear?.id
    ? semesterDraftsOverride.items
    : toSemesterDrafts(activeYear)
  const activeDraft = activeDraftOverride?.semesterId === activeSemester?.id
    ? activeDraftOverride.data
    : toActiveDraft(activeSemester)

  const setSemesterDrafts = (updater) => {
    const current = semesterDrafts
    const next = typeof updater === 'function' ? updater(current) : updater
    setSemesterDraftsOverride({ yearId: activeYear?.id, items: next })
  }

  const setActiveDraft = (updater) => {
    const current = activeDraft
    const next = typeof updater === 'function' ? updater(current) : updater
    setActiveDraftOverride({ semesterId: activeSemester?.id, data: next })
  }

  useEffect(() => {
    let cancelled = false
    api.listActivityTypes()
      .then((types) => {
        if (!cancelled) {
          setActivityTypes(types)
          setSelectedActivityTypeId((prev) => prev || (types[0] ? String(types[0].id) : ''))
        }
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [])

  async function runAction(fn, successMsg) {
    try {
      await fn()
      setSemesterDraftsOverride(null)
      setActiveDraftOverride(null)
      if (successMsg) onNotice({ type: 'success', text: successMsg })
      await onRefresh()
    } catch (err) {
      onNotice({ type: 'error', text: err.message })
    }
  }

  async function handleSaveYearWeights() {
    if (!activeYear) return
    await runAction(
      () =>
        api.updateSemesterWeights(activeYear.id, {
          semesters: semesterDrafts.map((s) => ({ id: s.id, weight: Number(s.weight) })),
        }),
      'Semester weights saved.',
    )
  }

  async function handleSaveSemesterStructure() {
    if (!activeDraft) return
    const subExamsFlat = activeDraft.exams.flatMap((ex) =>
      ex.subExams.map((sub) => ({
        id: sub.id,
        title: sub.title,
        weight: Number(sub.weight),
        maxScore: Number(sub.maxScore),
      })),
    )
    await runAction(
      () =>
        api.updateSemesterStructure(activeDraft.id, {
          activitiesWeight: Number(activeDraft.activitiesWeight),
          examsWeight: Number(activeDraft.examsWeight),
          exams: activeDraft.exams.map((ex) => ({
            id: ex.id,
            title: ex.title,
            weight: Number(ex.weight),
          })),
          subExams: subExamsFlat,
          activities: activeDraft.activities.map((a) => ({
            id: a.id,
            weight: Number(a.weight),
            maxScore: Number(a.maxScore),
            inverseScoring: Boolean(a.inverseScoring),
          })),
        }),
      'Semester structure & weights saved.',
    )
  }

  async function handleAddActivity() {
    if (!activeDraft) return
    if (newActivityName.trim()) {
      await runAction(async () => {
        const createdType = await api.createActivityType({
          name: newActivityName.trim(),
          inverseScoring: newActivityInverse,
        })
        await api.addActivity(activeDraft.id, createdType.id, 0, 5)
        setNewActivityName('')
        setActivityTypes(await api.listActivityTypes())
      }, 'Activity added.')
      return
    }
    if (selectedActivityTypeId) {
      await runAction(
        () => api.addActivity(activeDraft.id, Number(selectedActivityTypeId), 0, 5),
        'Activity added.',
      )
    }
  }

  if (!activeYear) {
    return (
      <div className="card">
        <h3>Initialize a School Year</h3>
        <div className="toolbar-group">
          <input type="number" value={newYearStart} onChange={(e) => setNewYearStart(Number(e.target.value))} />
          <span>/ {Number(newYearStart) + 1}</span>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => runAction(() => api.createYear(Number(newYearStart), Number(newYearStart) + 1), 'School year created.')}
          >
            Create School Year
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="stack">
      <div className="card">
        <div className="toolbar">
          <div>
            <h3 style={{ margin: 0 }}>School Year {activeYear.startYear}/{activeYear.endYear} — Semesters</h3>
            <span className="muted-inline">Synced sliders: total never exceeds 100%. Items with existing grades cannot be deleted.</span>
          </div>
          <div className="toolbar-group">
            {years.length > 1 && (
              <select
                aria-label="School year"
                value={activeYear.id}
                onChange={(e) => {
                  const chosen = years.find((y) => String(y.id) === String(e.target.value))
                  if (chosen?.semesters?.[0]) {
                    onSelectSemester(String(chosen.semesters[0].id))
                  }
                }}
              >
                {years.map((y) => (
                  <option key={y.id} value={y.id}>{y.startYear}/{y.endYear}</option>
                ))}
              </select>
            )}
            <button
              type="button"
              className="btn"
              onClick={() => runAction(() => api.addSemester(activeYear.id), 'Semester added.')}
            >
              + Add Semester
            </button>
            <button type="button" className="btn btn-primary" onClick={handleSaveYearWeights}>
              Save Semester Weights
            </button>
          </div>
        </div>

        <WeightSumBar
          label="Semester Weights"
          items={semesterDrafts}
          onBalance={() => setSemesterDrafts((prev) => balanceWeightsEvenly(prev))}
        />
        {semesterDrafts.map((sem, idx) => (
          <div className="slider-row-wide" key={sem.id}>
            <button
              type="button"
              className={`btn btn-sm ${String(sem.id) === String(activeDraft?.id) ? 'btn-primary' : ''}`}
              onClick={() => onSelectSemester(String(sem.id))}
            >
              Semester {sem.number}
            </button>
            <span className="badge-neutral">{sem.gradeCount} grades</span>
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={sem.weight}
              onChange={(e) => setSemesterDrafts((prev) => clampSyncedWeights(prev, idx, e.target.value))}
            />
            <strong>{sem.weight}%</strong>
            <button
              type="button"
              className="btn btn-sm btn-danger"
              title={sem.gradeCount > 0 ? 'Remove existing grades first' : 'Delete semester'}
              onClick={() => runAction(() => api.deleteSemester(sem.id), `Semester ${sem.number} removed.`)}
            >
              Delete
            </button>
          </div>
        ))}
      </div>

      {activeDraft && (
        <div className="card stack">
          <div className="toolbar">
            <h3 style={{ margin: 0 }}>Semester {activeDraft.number} — Grading Structure & Weights</h3>
            <div className="toolbar-group">
              <button
                type="button"
                className="btn"
                onClick={() => runAction(() => api.addExam(activeDraft.id, null, 0), 'Exam added.')}
              >
                + Add Exam
              </button>
              <button type="button" className="btn btn-primary" onClick={handleSaveSemesterStructure}>
                Save Structure & Weights
              </button>
            </div>
          </div>

          <div className="sub-card">
            <div className="slider-row">
              <span><strong>Semester GPA Split:</strong> Activities vs Exams</span>
              <input
                type="range"
                min={0}
                max={100}
                step={1}
                value={activeDraft.activitiesWeight}
                onChange={(e) => {
                  const aw = Math.max(0, Math.min(100, Number(e.target.value) || 0))
                  setActiveDraft({ ...activeDraft, activitiesWeight: aw, examsWeight: Math.round((100 - aw) * 100) / 100 })
                }}
              />
              <strong>{activeDraft.activitiesWeight}% / {activeDraft.examsWeight}%</strong>
            </div>
          </div>

          <div className="sub-card">
            <WeightSumBar
              label="Exam Weights"
              items={activeDraft.exams}
              onBalance={() => setActiveDraft({ ...activeDraft, exams: balanceWeightsEvenly(activeDraft.exams) })}
            />
            {activeDraft.exams.map((ex, ei) => (
              <div className="exam-config-box" key={ex.id}>
                <div className="slider-row-wide">
                  <input
                    type="text"
                    value={ex.title}
                    onChange={(e) =>
                      setActiveDraft({
                        ...activeDraft,
                        exams: activeDraft.exams.map((item, i) => (i === ei ? { ...item, title: e.target.value } : item)),
                      })
                    }
                  />
                  <span className="badge-neutral">{ex.gradeCount} grades</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={1}
                    value={ex.weight}
                    onChange={(e) =>
                      setActiveDraft({
                        ...activeDraft,
                        exams: clampSyncedWeights(activeDraft.exams, ei, e.target.value),
                      })
                    }
                  />
                  <strong>{ex.weight}%</strong>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => runAction(() => api.addSubExam(ex.id, null, 0, 20), 'Sub-exam added.')}
                  >
                    + Sub-Exam
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-danger"
                    onClick={() => runAction(() => api.deleteExam(ex.id), `${ex.title} removed.`)}
                  >
                    Delete
                  </button>
                </div>

                <div className="sub-exam-indent">
                  <WeightSumBar
                    label={`Sub-Exams for ${ex.title}`}
                    items={ex.subExams}
                    onBalance={() =>
                      setActiveDraft({
                        ...activeDraft,
                        exams: activeDraft.exams.map((item, i) =>
                          i === ei ? { ...item, subExams: balanceWeightsEvenly(item.subExams) } : item,
                        ),
                      })
                    }
                  />
                  {ex.subExams.map((sub, si) => (
                    <div className="slider-row-wide" key={sub.id}>
                      <input
                        type="text"
                        value={sub.title}
                        onChange={(e) =>
                          setActiveDraft({
                            ...activeDraft,
                            exams: activeDraft.exams.map((item, i) =>
                              i === ei
                                ? {
                                    ...item,
                                    subExams: item.subExams.map((u, ui) => (ui === si ? { ...u, title: e.target.value } : u)),
                                  }
                                : item,
                            ),
                          })
                        }
                      />
                      <label style={{ fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                        Max
                        <input
                          type="number"
                          min={1}
                          max={20}
                          style={{ width: '58px' }}
                          value={sub.maxScore}
                          onChange={(e) =>
                            setActiveDraft({
                              ...activeDraft,
                              exams: activeDraft.exams.map((item, i) =>
                                i === ei
                                  ? {
                                      ...item,
                                      subExams: item.subExams.map((u, ui) => (ui === si ? { ...u, maxScore: Number(e.target.value) } : u)),
                                    }
                                  : item,
                              ),
                            })
                          }
                        />
                      </label>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        step={1}
                        value={sub.weight}
                        onChange={(e) =>
                          setActiveDraft({
                            ...activeDraft,
                            exams: activeDraft.exams.map((item, i) =>
                              i === ei ? { ...item, subExams: clampSyncedWeights(item.subExams, si, e.target.value) } : item,
                            ),
                          })
                        }
                      />
                      <strong>{sub.weight}%</strong>
                      <span className="badge-neutral">{sub.gradeCount}g</span>
                      <button
                        type="button"
                        className="btn btn-sm btn-danger"
                        onClick={() => runAction(() => api.deleteSubExam(sub.id), `${sub.title} removed.`)}
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="sub-card">
            <WeightSumBar
              label="Integrated Activity Weights"
              items={activeDraft.activities}
              onBalance={() => setActiveDraft({ ...activeDraft, activities: balanceWeightsEvenly(activeDraft.activities) })}
            />
            {activeDraft.activities.map((act, ai) => (
              <div className="slider-row-wide" key={act.id}>
                <span><strong>{act.activityTypeName}</strong></span>
                <label style={{ fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                  <input
                    type="checkbox"
                    checked={act.inverseScoring}
                    onChange={(e) =>
                      setActiveDraft({
                        ...activeDraft,
                        activities: activeDraft.activities.map((a, i) =>
                          i === ai ? { ...a, inverseScoring: e.target.checked } : a,
                        ),
                      })
                    }
                  />
                  Inverse
                </label>
                <label style={{ fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                  Max
                  <input
                    type="number"
                    min={1}
                    max={20}
                    style={{ width: '58px' }}
                    value={act.maxScore}
                    onChange={(e) =>
                      setActiveDraft({
                        ...activeDraft,
                        activities: activeDraft.activities.map((a, i) =>
                          i === ai ? { ...a, maxScore: Number(e.target.value) } : a,
                        ),
                      })
                    }
                  />
                </label>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={act.weight}
                  onChange={(e) =>
                    setActiveDraft({
                      ...activeDraft,
                      activities: clampSyncedWeights(activeDraft.activities, ai, e.target.value),
                    })
                  }
                />
                <strong>{act.weight}%</strong>
                <span className="badge-neutral">{act.gradeCount}g</span>
                <button
                  type="button"
                  className="btn btn-sm btn-danger"
                  onClick={() => runAction(() => api.deleteActivity(act.id), `${act.activityTypeName} removed.`)}
                >
                  ×
                </button>
              </div>
            ))}

            <div className="toolbar-group" style={{ marginTop: '0.85rem' }}>
              <select value={selectedActivityTypeId} onChange={(e) => setSelectedActivityTypeId(e.target.value)}>
                {activityTypes.map((t) => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
              <input
                type="text"
                placeholder="Or new activity type name..."
                value={newActivityName}
                onChange={(e) => setNewActivityName(e.target.value)}
              />
              <label style={{ fontSize: '0.82rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                <input type="checkbox" checked={newActivityInverse} onChange={(e) => setNewActivityInverse(e.target.checked)} />
                Inverse
              </label>
              <button type="button" className="btn btn-sm" onClick={handleAddActivity}>
                + Add Activity
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
