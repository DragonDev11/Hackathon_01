import { Fragment, useMemo, useState } from 'react'
import { api } from '../services/api'

function keyOf(studentId, assessmentId) {
  return `${studentId}:${assessmentId}`
}

export default function GradesPage({
  classes,
  selectedClassId,
  onSelectClass,
  semesters,
  selectedSemesterId,
  onSelectSemester,
  students,
  exams,
  activities,
  grades,
  stats,
  onRefresh,
  onNotice,
  onOpenStudentProfile,
}) {
  const [filterExamId, setFilterExamId] = useState('ALL')
  const [draftsByScope, setDraftsByScope] = useState({})
  const [saving, setSaving] = useState(false)
  const [exporting, setExporting] = useState(false)

  const scopeKey = `${selectedClassId || ''}:${selectedSemesterId || ''}`
  const drafts = useMemo(() => draftsByScope[scopeKey] || {}, [draftsByScope, scopeKey])

  const activeStudents = useMemo(() => students.filter((s) => !s.archived), [students])

  const gradeMap = useMemo(() => {
    const map = new Map()
    for (const g of grades) {
      map.set(keyOf(g.studentId, g.assessmentId), g)
    }
    return map
  }, [grades])

  const resultMap = useMemo(() => {
    const map = new Map()
    for (const r of stats?.rankings || []) {
      map.set(r.studentId, r)
    }
    return map
  }, [stats])

  const visibleExams = useMemo(() => {
    if (filterExamId === 'ACTIVITIES') return []
    if (filterExamId === 'ALL') return exams
    return exams.filter((e) => String(e.id) === String(filterExamId))
  }, [exams, filterExamId])

  const showActivities = filterExamId === 'ALL' || filterExamId === 'ACTIVITIES'

  const maxScoreByAssessment = useMemo(() => {
    const map = new Map()
    for (const ex of exams) {
      map.set(ex.id, 20)
      for (const sub of ex.subExams || []) {
        map.set(sub.id, Number(sub.maxScore) || 20)
      }
    }
    for (const act of activities) {
      map.set(act.id, Number(act.maxScore) || 5)
    }
    return map
  }, [exams, activities])

  function getCellState(studentId, assessmentId) {
    const k = keyOf(studentId, assessmentId)
    if (drafts[k]) return drafts[k]
    const existing = gradeMap.get(k)
    return {
      value: existing ? String(existing.value) : '',
      absent: existing ? Boolean(existing.absent) : false,
      remarks: existing?.remarks || '',
    }
  }

  function updateCell(studentId, assessmentId, patch) {
    const k = keyOf(studentId, assessmentId)
    const current = getCellState(studentId, assessmentId)
    setDraftsByScope((prev) => ({
      ...prev,
      [scopeKey]: {
        ...(prev[scopeKey] || {}),
        [k]: { ...current, ...patch },
      },
    }))
  }

  function discardDrafts() {
    setDraftsByScope((prev) => {
      const next = { ...prev }
      delete next[scopeKey]
      return next
    })
  }

  const dirtyCount = Object.keys(drafts).length

  async function handleSaveProgress() {
    if (dirtyCount === 0) return
    const payload = []
    for (const [k, cell] of Object.entries(drafts)) {
      const [studentId, assessmentId] = k.split(':').map(Number)
      const trimmed = String(cell.value ?? '').trim()
      const isEmpty = trimmed === '' && !cell.absent
      if (!isEmpty && !cell.absent) {
        const numeric = Number(trimmed)
        const max = Math.min(20, maxScoreByAssessment.get(assessmentId) ?? 20)
        if (Number.isNaN(numeric) || numeric < 0 || numeric > max) {
          onNotice({ type: 'error', text: `Invalid score "${trimmed}". Scores must be between 0 and ${max}.` })
          return
        }
      }
      payload.push({
        studentId,
        assessmentId,
        value: isEmpty ? null : Number(trimmed || 0),
        absent: Boolean(cell.absent),
        remarks: cell.remarks || null,
        clear: isEmpty,
      })
    }
    setSaving(true)
    try {
      await api.saveGradesBulk(payload)
      discardDrafts()
      onNotice({ type: 'success', text: `Saved ${payload.length} cell change(s). You can resume anytime.` })
      await onRefresh()
    } catch (err) {
      onNotice({ type: 'error', text: err.message })
    } finally {
      setSaving(false)
    }
  }

  async function handleExportExcel() {
    if (!selectedClassId || !selectedSemesterId) return
    setExporting(true)
    try {
      const url = api.exportExcelUrl(selectedClassId, selectedSemesterId)
      const response = await fetch(url)
      if (!response.ok) {
        let message = `HTTP ${response.status}`
        try {
          const err = await response.json()
          message = err.message || err.error || message
        } catch {
          // ignore non-JSON
        }
        throw new Error(message)
      }
      const blob = await response.blob()
      const disposition = response.headers.get('Content-Disposition') || ''
      const match = disposition.match(/filename="?([^"]+)"?/)
      const filename = match ? match[1] : `export_notesCC_${selectedClassId}_S${selectedSemesterId}.xlsx`
      const link = document.createElement('a')
      link.href = URL.createObjectURL(blob)
      link.download = filename
      document.body.appendChild(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(link.href)
      onNotice({ type: 'success', text: `Exported ${filename}` })
    } catch (err) {
      onNotice({ type: 'error', text: `Export failed: ${err.message}` })
    } finally {
      setExporting(false)
    }
  }

  async function handleClearColumn(assessmentId, label) {
    try {
      const res = await api.clearGradesForAssessment(assessmentId)
      onNotice({ type: 'success', text: `Cleared ${res.deleted} grade(s) for ${label}.` })
      await onRefresh()
    } catch (err) {
      onNotice({ type: 'error', text: err.message })
    }
  }

  return (
    <div className="card stack">
      <div className="toolbar">
        <div className="toolbar-group">
          <select value={selectedClassId} onChange={(e) => onSelectClass(e.target.value)} aria-label="Class">
            {classes.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          {semesters?.length > 0 && onSelectSemester && (
            <select value={selectedSemesterId} onChange={(e) => onSelectSemester(e.target.value)} aria-label="Semester">
              {semesters.map((s) => (
                <option key={s.id} value={s.id}>{s.label}</option>
              ))}
            </select>
          )}
          <select value={filterExamId} onChange={(e) => setFilterExamId(e.target.value)} aria-label="Exam filter">
            <option value="ALL">All Exams & Integrated Activities</option>
            {exams.map((ex) => (
              <option key={ex.id} value={ex.id}>
                {ex.title || `Exam ${ex.number}`} ({ex.weight}%)
              </option>
            ))}
            <option value="ACTIVITIES">Integrated Activities Only</option>
          </select>
          {dirtyCount > 0 && <span className="badge badge-warn">{dirtyCount} unsaved change(s)</span>}
        </div>

        <div className="toolbar-group">
          {dirtyCount > 0 && (
            <button type="button" className="btn btn-sm" onClick={discardDrafts}>
              Discard
            </button>
          )}
          <button
            type="button"
            className="btn btn-primary"
            disabled={dirtyCount === 0 || saving}
            onClick={handleSaveProgress}
          >
            {saving ? 'Saving...' : 'Save Progress'}
          </button>
          <button
            type="button"
            className="btn"
            disabled={!selectedClassId || !selectedSemesterId || exporting}
            onClick={handleExportExcel}
          >
            {exporting ? 'Exporting...' : 'Export Massar (.xlsx)'}
          </button>
        </div>
      </div>

      {activeStudents.length === 0 ? (
        <div className="empty-state">No active students in this class yet. Import a Massar list or add students first.</div>
      ) : (
        <div className="table-wrap">
          <table className="spreadsheet-table">
            <thead>
              <tr>
                <th rowSpan={2}>Massar</th>
                <th rowSpan={2}>Student</th>
                {visibleExams.map((ex) => {
                  const colSpan = Math.max(ex.subExams?.length || 1, 1) + 1
                  return (
                    <th key={`ex-h-${ex.id}`} colSpan={colSpan} className="group-header">
                      {ex.title || `Exam ${ex.number}`} ({ex.weight}%)
                    </th>
                  )
                })}
                {showActivities && activities.length > 0 && (
                  <th colSpan={activities.length + 1} className="group-header">
                    Integrated Activities ({stats?.activitiesWeight ?? 50}%)
                  </th>
                )}
                <th rowSpan={2}>GPA (/20)</th>
              </tr>
              <tr>
                {visibleExams.map((ex) => (
                  <Fragment key={`ex-sub-group-${ex.id}`}>
                    {(ex.subExams?.length ? ex.subExams : [{ id: ex.id, title: 'Total', maxScore: 20, weight: 100 }]).map((sub) => (
                      <th key={`sub-h-${sub.id}`} className="sub-col-header">
                        <div>{sub.title}</div>
                        <small>/{sub.maxScore} ({sub.weight}%)</small>
                        <button
                          type="button"
                          className="tiny-clear"
                          title={`Clear all grades for ${sub.title}`}
                          onClick={() => handleClearColumn(sub.id, sub.title)}
                        >
                          clear
                        </button>
                      </th>
                    ))}
                    <th key={`et-h-${ex.id}`} className="calc-col">ET /20</th>
                  </Fragment>
                ))}
                {showActivities && activities.map((act) => (
                  <th key={`act-h-${act.id}`} className="sub-col-header">
                    <div>{act.activityTypeName}</div>
                    <small>/{act.maxScore} ({act.inverseScoring ? 'inv' : 'dir'}, {act.weight}%)</small>
                    <button
                      type="button"
                      className="tiny-clear"
                      title={`Clear all grades for ${act.activityTypeName}`}
                      onClick={() => handleClearColumn(act.id, act.activityTypeName)}
                    >
                      clear
                    </button>
                  </th>
                ))}
                {showActivities && activities.length > 0 && <th className="calc-col">IAT /20</th>}
              </tr>
            </thead>
            <tbody>
              {activeStudents.map((s) => {
                const res = resultMap.get(s.id)
                return (
                  <tr key={s.id}>
                    <td>{s.massarCode}</td>
                    <td>
                      <button type="button" className="link-btn" onClick={() => onOpenStudentProfile(s.id)}>
                        {s.familyName} {s.name}
                      </button>
                    </td>
                    {visibleExams.map((ex) => {
                      const breakdown = res?.examBreakdowns?.find((b) => b.examId === ex.id)
                      const cols = ex.subExams?.length ? ex.subExams : [{ id: ex.id, maxScore: 20 }]
                      return (
                        <Fragment key={`ex-row-${s.id}-${ex.id}`}>
                          {cols.map((sub) => {
                            const cell = getCellState(s.id, sub.id)
                            return (
                              <td key={keyOf(s.id, sub.id)} className="cell-input-wrap">
                                <input
                                  type="number"
                                  step="0.25"
                                  min="0"
                                  max={sub.maxScore || 20}
                                  disabled={cell.absent}
                                  className={`sheet-input ${drafts[keyOf(s.id, sub.id)] ? 'dirty' : ''}`}
                                  value={cell.absent ? '0' : cell.value}
                                  onChange={(e) => updateCell(s.id, sub.id, { value: e.target.value })}
                                />
                                <label className="abs-toggle" title="Mark absent">
                                  <input
                                    type="checkbox"
                                    checked={cell.absent}
                                    onChange={(e) => updateCell(s.id, sub.id, { absent: e.target.checked, value: e.target.checked ? '0' : cell.value })}
                                  />
                                  A
                                </label>
                              </td>
                            )
                          })}
                          <td key={`et-${s.id}-${ex.id}`} className="calc-col">
                            <strong>{breakdown?.examTotal ?? '0.00'}</strong>
                          </td>
                        </Fragment>
                      )
                    })}
                    {showActivities && activities.map((act) => {
                      const cell = getCellState(s.id, act.id)
                      return (
                        <td key={keyOf(s.id, act.id)} className="cell-input-wrap">
                          <input
                            type="number"
                            step="0.25"
                            min="0"
                            max={act.maxScore || 5}
                            disabled={cell.absent}
                            className={`sheet-input ${drafts[keyOf(s.id, act.id)] ? 'dirty' : ''}`}
                            value={cell.absent ? '0' : cell.value}
                            onChange={(e) => updateCell(s.id, act.id, { value: e.target.value })}
                          />
                          <label className="abs-toggle" title="Mark absent">
                            <input
                              type="checkbox"
                              checked={cell.absent}
                              onChange={(e) => updateCell(s.id, act.id, { absent: e.target.checked, value: e.target.checked ? '0' : cell.value })}
                            />
                            A
                          </label>
                        </td>
                      )
                    })}
                    {showActivities && activities.length > 0 && (
                      <td className="calc-col">
                        <strong>{res?.integratedActivitiesTotal ?? '0.00'}</strong>
                      </td>
                    )}
                    <td className="calc-col">
                      <span className={`badge ${res?.passed ? 'badge-pass' : 'badge-fail'}`}>
                        {res?.gpa ?? '0.00'}
                      </span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
