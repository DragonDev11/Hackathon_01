const API_BASE = import.meta.env.VITE_API_URL || '/api'

async function request(path, options = {}) {
  const isFormData = options.body instanceof FormData
  const headers = isFormData
    ? { ...options.headers }
    : { 'Content-Type': 'application/json', ...options.headers }

  let response
  try {
    response = await fetch(`${API_BASE}${path}`, { ...options, headers })
  } catch {
    const err = new Error('Unable to reach the backend server. Ensure Spring Boot is running on port 8080.')
    err.code = 'NETWORK_ERROR'
    err.status = 0
    throw err
  }

  if (!response.ok) {
    let message = `HTTP ${response.status}`
    try {
      const errBody = await response.json()
      message = errBody.message || errBody.error || message
    } catch {
      try {
        const text = await response.text()
        if (text) message = text
      } catch {
        // ignore
      }
    }
    const err = new Error(message)
    err.status = response.status
    throw err
  }

  if (response.status === 204) return null
  return response.json()
}

export const api = {
  // Auth, onboarding & profile
  authStatus: () => request('/auth/status'),
  register: (payload) =>
    request('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  completeOnboarding: (payload) =>
    request('/auth/onboarding', { method: 'POST', body: JSON.stringify(payload) }),
  login: (payload) =>
    request('/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  getProfile: (professorId, schoolYearId) => {
    const q = new URLSearchParams()
    if (professorId) q.set('professorId', professorId)
    if (schoolYearId) q.set('schoolYearId', schoolYearId)
    const qs = q.toString()
    return request(`/auth/profile${qs ? `?${qs}` : ''}`)
  },
  updateProfile: (professorId, payload) =>
    request(`/auth/professors/${professorId}/profile`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  changePassword: (professorId, payload) =>
    request(`/auth/professors/${professorId}/password`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  assignClasses: (professorId, classIds) =>
    request(`/auth/professors/${professorId}/classes`, {
      method: 'PUT',
      body: JSON.stringify(classIds),
    }),
  listSubjects: () => request('/auth/subjects'),
  createSubject: (name) =>
    request('/auth/subjects', { method: 'POST', body: JSON.stringify({ name }) }),

  // Schools & classes
  listSchools: () => request('/schools'),
  createSchool: (payload) =>
    request('/schools', { method: 'POST', body: JSON.stringify(payload) }),
  updateSchool: (id, payload) =>
    request(`/schools/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteSchool: (id) => request(`/schools/${id}`, { method: 'DELETE' }),
  listClasses: (schoolYearId, options = {}) => {
    const q = new URLSearchParams()
    if (schoolYearId) q.set('schoolYearId', schoolYearId)
    const qs = q.toString()
    return request(`/classes${qs ? `?${qs}` : ''}`, options)
  },
  createClass: (payload) =>
    request('/classes', { method: 'POST', body: JSON.stringify(payload) }),
  updateClass: (id, payload) =>
    request(`/classes/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteClass: (id, schoolYearId) => {
    const qs = schoolYearId ? `?schoolYearId=${schoolYearId}` : ''
    return request(`/classes/${id}${qs}`, { method: 'DELETE' })
  },

  // Students
  listStudents: (params = {}, options = {}) => {
    const query = new URLSearchParams()
    if (params.schoolYearId) query.set('schoolYearId', params.schoolYearId)
    if (params.classId) query.set('classId', params.classId)
    if (params.includeArchived) query.set('includeArchived', 'true')
    if (params.search) query.set('search', params.search)
    const qs = query.toString()
    return request(`/students${qs ? `?${qs}` : ''}`, options)
  },
  getStudentById: (id) => request(`/students/${id}`),
  getStudentProfile: (studentId, semesterId, schoolYearId, options = {}) => {
    const q = new URLSearchParams()
    if (semesterId) q.set('semesterId', semesterId)
    if (schoolYearId) q.set('schoolYearId', schoolYearId)
    const qs = q.toString()
    return request(`/grading/students/${studentId}/profile${qs ? `?${qs}` : ''}`, options)
  },
  createStudent: (payload) =>
    request('/students', { method: 'POST', body: JSON.stringify(payload) }),
  updateStudent: (id, payload) =>
    request(`/students/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  archiveStudent: (id, archived = true) =>
    request(`/students/${id}/archive?archived=${archived}`, { method: 'PATCH' }),
  deleteStudent: (id) => request(`/students/${id}`, { method: 'DELETE' }),

  // Academic structure & grades
  listYears: () => request('/academic/years'),
  createYear: (startYear, endYear) =>
    request(`/academic/years?startYear=${startYear}&endYear=${endYear}`, {
      method: 'POST',
    }),
  updateSemesterWeights: (yearId, payload) =>
    request(`/academic/years/${yearId}/semester-weights`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  addSemester: (yearId) =>
    request(`/academic/years/${yearId}/semesters`, { method: 'POST' }),
  deleteSemester: (semesterId) =>
    request(`/academic/semesters/${semesterId}`, { method: 'DELETE' }),
  updateSemesterStructure: (semesterId, payload) =>
    request(`/academic/semesters/${semesterId}/structure`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  listExams: (semesterId) => request(`/academic/semesters/${semesterId}/exams`),
  addExam: (semesterId, title, weight) => {
    const q = new URLSearchParams()
    if (title) q.set('title', title)
    if (weight !== undefined && weight !== null) q.set('weight', String(weight))
    return request(
      `/academic/semesters/${semesterId}/exams${q.toString() ? `?${q}` : ''}`,
      { method: 'POST' },
    )
  },
  deleteExam: (examId) =>
    request(`/academic/exams/${examId}`, { method: 'DELETE' }),

  addSubExam: (examId, title, weight, maxScore) => {
    const q = new URLSearchParams()
    if (title) q.set('title', title)
    if (weight !== undefined && weight !== null) q.set('weight', String(weight))
    if (maxScore !== undefined && maxScore !== null)
      q.set('maxScore', String(maxScore))
    return request(
      `/academic/exams/${examId}/sub-exams${q.toString() ? `?${q}` : ''}`,
      { method: 'POST' },
    )
  },
  deleteSubExam: (subExamId) =>
    request(`/academic/sub-exams/${subExamId}`, { method: 'DELETE' }),

  listActivityTypes: () => request('/academic/activity-types'),
  createActivityType: (payload) =>
    request('/academic/activity-types', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  listActivities: (semesterId) =>
    request(`/academic/semesters/${semesterId}/activities`),
  addActivity: (semesterId, activityTypeId, weight, maxScore) => {
    const q = new URLSearchParams({ activityTypeId: String(activityTypeId) })
    if (weight !== undefined && weight !== null) q.set('weight', String(weight))
    if (maxScore !== undefined && maxScore !== null)
      q.set('maxScore', String(maxScore))
    return request(`/academic/semesters/${semesterId}/activities?${q}`, {
      method: 'POST',
    })
  },
  deleteActivity: (activityId) =>
    request(`/academic/activities/${activityId}`, { method: 'DELETE' }),

  listGradesForClass: (classId, schoolYearId, semesterId, options = {}) => {
    const q = new URLSearchParams()
    if (schoolYearId) q.set('schoolYearId', schoolYearId)
    if (semesterId) q.set('semesterId', semesterId)
    const qs = q.toString()
    return request(`/academic/classes/${classId}/grades${qs ? `?${qs}` : ''}`, options)
  },
  listGradesForStudent: (studentId, schoolYearId, semesterId, options = {}) => {
    const q = new URLSearchParams()
    if (schoolYearId) q.set('schoolYearId', schoolYearId)
    if (semesterId) q.set('semesterId', semesterId)
    const qs = q.toString()
    return request(`/academic/students/${studentId}/grades${qs ? `?${qs}` : ''}`, options)
  },
  upsertGrade: (payload) =>
    request('/academic/grades', { method: 'PUT', body: JSON.stringify(payload) }),
  saveGradesBulk: (grades, schoolYearId) =>
    request('/academic/grades/bulk', {
      method: 'PUT',
      body: JSON.stringify({ schoolYearId: schoolYearId || null, grades }),
    }),
  deleteGrade: (gradeId) =>
    request(`/academic/grades/${gradeId}`, { method: 'DELETE' }),
  clearGradesForAssessment: (assessmentId) =>
    request(`/academic/assessments/${assessmentId}/grades`, { method: 'DELETE' }),

  // Grading & statistics
  getGradingConfig: () => request('/grading/config'),
  updateGradingConfig: (payload) =>
    request('/grading/config', { method: 'PUT', body: JSON.stringify(payload) }),
  getClassStatistics: (classId, semesterId, schoolYearId, options = {}) => {
    const q = new URLSearchParams()
    if (schoolYearId) q.set('schoolYearId', schoolYearId)
    const qs = q.toString()
    return request(
      `/grading/classes/${classId}/semesters/${semesterId}/statistics${qs ? `?${qs}` : ''}`,
      options,
    )
  },

  // Live Gemini AI Assistant (year-scoped DB snapshot injected server-side)
  getAiStatus: (schoolYearId, options = {}) => {
    const qs = schoolYearId ? `?schoolYearId=${schoolYearId}` : ''
    return request(`/ai/status${qs}`, options)
  },
  sendAiChat: (payload) =>
    request('/ai/chat', { method: 'POST', body: JSON.stringify(payload) }),

  // Massar Excel import/export (Python ExcelSystem via Spring Boot)
  previewExcelImport: (file, schoolYearId) => {
    const formData = new FormData()
    formData.append('file', file)
    const qs = schoolYearId ? `?schoolYearId=${schoolYearId}` : ''
    return request(`/excel/import/preview${qs}`, { method: 'POST', body: formData })
  },
  confirmExcelImport: (parsedPayload, schoolYearId) => {
    const qs = schoolYearId ? `?schoolYearId=${schoolYearId}` : ''
    return request(`/excel/import/confirm${qs}`, {
      method: 'POST',
      body: JSON.stringify({
        ...parsedPayload,
        schoolYearId: schoolYearId ?? parsedPayload?.schoolYearId ?? null,
      }),
    })
  },
  exportExcelUrl: (classId, semesterId, schoolYearId) => {
    const qs = schoolYearId ? `?schoolYearId=${schoolYearId}` : ''
    return `${API_BASE}/excel/export/classes/${classId}/semesters/${semesterId}${qs}`
  },
  downloadExportExcel: async (classId, semesterId, schoolYearId) => {
    const qs = schoolYearId ? `?schoolYearId=${schoolYearId}` : ''
    const response = await fetch(
      `${API_BASE}/excel/export/classes/${classId}/semesters/${semesterId}${qs}`,
    )
    if (!response.ok) {
      let message = `Export failed (HTTP ${response.status})`
      try {
        const errBody = await response.json()
        message = errBody.message || errBody.error || message
      } catch {
        // ignore
      }
      const err = new Error(message)
      err.status = response.status
      throw err
    }
    const blob = await response.blob()
    const disposition = response.headers.get('Content-Disposition') || ''
    const match = disposition.match(/filename="?([^";]+)"?/i)
    const filename = match ? match[1] : `export_notesCC_class${classId}_S${semesterId}.xlsx`
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
    return filename
  },
}
