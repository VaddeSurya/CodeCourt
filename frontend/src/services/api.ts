import axios from "axios"

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:3000",
  headers: { "Content-Type": "application/json" },
  timeout: 30000,
})

api.interceptors.request.use(config => {
  const token = localStorage.getItem("token")
  if (token) config.headers.Authorization = "Bearer " + token
  return config
})

export const register = (email: string, name: string, password: string) =>
  api.post("/auth/register", { email, name, password }).then(r => r.data)

export const login = (email: string, password: string) =>
  api.post("/auth/login", { email, password }).then(r => r.data)

export const getMe = () => api.get("/auth/me").then(r => r.data)

export const getQuestions = () => api.get("/questions").then(r => r.data)

export const getQuestion = (id: string) => api.get(`/question/${id}`).then(r => r.data)

export const runCode = (code: string, language: string, input: string) =>
  api.post("/run", { code, language, input }).then(r => r.data)

export const runExamples = (questionId: string, code: string, language: string) =>
  api.post(`/run-examples/${questionId}`, { code, language }).then(r => r.data)

export const submitCode = (questionId: string, code: string, language: string, assessmentId?: string) =>
  api.post(`/submit/${questionId}`, { code, language, assessmentId }).then(r => r.data)

export const getSubmission = (id: string) => api.get(`/submission/${id}`).then(r => r.data)

export const getSolvedIds = () => api.get("/progress/solved").then(r => r.data.solvedIds)

export const getSubmissionHistory = (questionId: string) =>
  api.get(`/progress/submissions/${questionId}`).then(r => r.data)

export const getSubmissionDetail = (id: string) =>
  api.get(`/progress/submission-detail/${id}`).then(r => r.data)

// Published solutions - public practice questions only (backend enforces this too)
export const getSolutions = (questionId: string) =>
  api.get(`/questions/${questionId}/solutions`).then(r => r.data)

export const getSolutionDetail = (id: string) => api.get(`/solutions/${id}`).then(r => r.data)

export const publishSolution = (questionId: string, submissionId: string, title: string, body: string) =>
  api.post(`/questions/${questionId}/solutions`, { submissionId, title, body }).then(r => r.data)

export const updateSolution = (id: string, title: string, body: string) =>
  api.patch(`/solutions/${id}`, { title, body }).then(r => r.data)

export const deleteSolution = (id: string) => api.delete(`/solutions/${id}`).then(r => r.data)

export const addSolutionComment = (solutionId: string, body: string) =>
  api.post(`/solutions/${solutionId}/comments`, { body }).then(r => r.data)

export const deleteSolutionComment = (commentId: string) =>
  api.delete(`/solutions/comments/${commentId}`).then(r => r.data)

export const getDashboardStats = () => api.get("/dashboard/stats").then(r => r.data)

export const getRecentSubmissions = () => api.get("/dashboard/recent-submissions").then(r => r.data)

export const createOrg = (name: string) => api.post("/orgs", { name }).then(r => r.data)

export const getMyOrgs = () => api.get("/orgs").then(r => r.data)

export const getOrg = (orgId: string) => api.get(`/orgs/${orgId}`).then(r => r.data)

export const getOrgMembers = (orgId: string) => api.get(`/orgs/${orgId}/members`).then(r => r.data)

export const inviteMember = (orgId: string, email: string, role: string) =>
  api.post(`/orgs/${orgId}/invite`, { email, role }).then(r => r.data)

export const removeMember = (orgId: string, userId: string) =>
  api.delete(`/orgs/${orgId}/members/${userId}`).then(r => r.data)

export const updateMemberRole = (orgId: string, userId: string, role: string) =>
  api.patch(`/orgs/${orgId}/members/${userId}/role`, { role }).then(r => r.data)

export const getOrgQuestions = (orgId: string) => api.get(`/orgs/${orgId}/questions`).then(r => r.data)

export const getOrgQuestion = (orgId: string, questionId: string) =>
  api.get(`/orgs/${orgId}/questions/${questionId}`).then(r => r.data)

export const createOrgQuestion = (orgId: string, data: any) =>
  api.post(`/orgs/${orgId}/questions`, data).then(r => r.data)

export const updateOrgQuestion = (orgId: string, questionId: string, data: any) =>
  api.put(`/orgs/${orgId}/questions/${questionId}`, data).then(r => r.data)

export const publishOrgQuestion = (orgId: string, questionId: string) =>
  api.patch(`/orgs/${orgId}/questions/${questionId}/publish`).then(r => r.data)

export const unpublishOrgQuestion = (orgId: string, questionId: string) =>
  api.patch(`/orgs/${orgId}/questions/${questionId}/unpublish`).then(r => r.data)

export const deleteOrgQuestion = (orgId: string, questionId: string) =>
  api.delete(`/orgs/${orgId}/questions/${questionId}`).then(r => r.data)

export default api

export const getOrgAssessments = (orgId: string) => api.get(`/orgs/${orgId}/assessments`).then(r => r.data)

export const getOrgAssessment = (orgId: string, assessmentId: string) =>
  api.get(`/orgs/${orgId}/assessments/${assessmentId}`).then(r => r.data)

export const createAssessment = (orgId: string, data: any) =>
  api.post(`/orgs/${orgId}/assessments`, data).then(r => r.data)

export const updateAssessment = (orgId: string, assessmentId: string, data: any) =>
  api.put(`/orgs/${orgId}/assessments/${assessmentId}`, data).then(r => r.data)

export const publishAssessment = (orgId: string, assessmentId: string) =>
  api.patch(`/orgs/${orgId}/assessments/${assessmentId}/publish`).then(r => r.data)

export const closeAssessment = (orgId: string, assessmentId: string) =>
  api.patch(`/orgs/${orgId}/assessments/${assessmentId}/close`).then(r => r.data)

export const addAssessmentQuestion = (orgId: string, assessmentId: string, questionId: string, marks: number) =>
  api.post(`/orgs/${orgId}/assessments/${assessmentId}/questions`, { questionId, marks }).then(r => r.data)

export const removeAssessmentQuestion = (orgId: string, assessmentId: string, questionId: string) =>
  api.delete(`/orgs/${orgId}/assessments/${assessmentId}/questions/${questionId}`).then(r => r.data)

export const inviteCandidates = (orgId: string, assessmentId: string, emails: string[]) =>
  api.post(`/orgs/${orgId}/assessments/${assessmentId}/invite`, { emails }).then(r => r.data)

export const getAssessmentResults = (orgId: string, assessmentId: string) =>
  api.get(`/orgs/${orgId}/assessments/${assessmentId}/results`).then(r => r.data)

export const getMyInvitations = () => api.get("/assessments/my-invitations").then(r => r.data)

export const startAttempt = (assessmentId: string) =>
  api.post(`/assessments/${assessmentId}/start`).then(r => r.data)

export const getAttemptStatus = (assessmentId: string) =>
  api.get(`/assessments/${assessmentId}/attempt`).then(r => r.data)

export const finishAttempt = (assessmentId: string) =>
  api.post(`/assessments/${assessmentId}/finish`).then(r => r.data)

export const updateAssessmentQuestionMarks = (orgId: string, assessmentId: string, questionId: string, marks: number) =>
  api.patch(`/orgs/${orgId}/assessments/${assessmentId}/questions/${questionId}`, { marks }).then(r => r.data)

export const getMyAttempts = () => api.get("/assessments/my-attempts").then(r => r.data)

export const getMyAssessmentResults = (assessmentId: string) =>
  api.get(`/assessments/${assessmentId}/my-results`).then(r => r.data)

export const getCandidateResults = (orgId: string, assessmentId: string, userId: string) =>
  api.get(`/orgs/${orgId}/assessments/${assessmentId}/results/${userId}`).then(r => r.data)

export const saveDraft = (questionId: string, assessmentId: string | null, language: string, code: string) =>
  api.post("/drafts", { questionId, assessmentId, language, code }).then(r => r.data)

export const getDraft = (questionId: string, assessmentId: string | null, language: string) =>
  api.get("/drafts", { params: { questionId, assessmentId, language } }).then(r => r.data)

export const getAllDrafts = (assessmentId: string | null) =>
  api.get("/drafts/all", { params: { assessmentId } }).then(r => r.data)

export const logIntegrityEvent = (assessmentId: string, eventType: string, questionIndex: number | null, questionTitle: string | null, details?: string) =>
  api.post('/integrity/log', { assessmentId, eventType, questionIndex, questionTitle, details }).then(r => r.data)

export const getIntegrityEvents = (assessmentId: string, userId: string) =>
  api.get('/integrity/' + assessmentId + '/events/' + userId).then(r => r.data)

export const getAssessmentInfo = (assessmentId: string) =>
  api.get(`/assessments/${assessmentId}/info`).then(r => r.data)



export const getAssessmentEditors = (orgId: string, assessmentId: string) =>
  api.get(`/orgs/${orgId}/assessments/${assessmentId}/editors`).then(r => r.data)

export const setAssessmentEditors = (orgId: string, assessmentId: string, data: { editors: string[], viewers: string[] }) =>
  api.put(`/orgs/${orgId}/assessments/${assessmentId}/editors`, data).then(r => r.data)

export const removeInvitation = (orgId: string, assessmentId: string, invitationId: string) =>
  api.delete(`/orgs/${orgId}/assessments/${assessmentId}/invitations/${invitationId}`).then(r => r.data)

// Admin APIs
export const getAdminStats = () => api.get("/admin/stats").then(r => r.data)
export const getAdminUsers = () => api.get("/admin/users").then(r => r.data)
export const getAdminOrgs = () => api.get("/admin/orgs").then(r => r.data)
export const suspendUser = (userId: string) => api.patch(`/admin/users/${userId}/suspend`).then(r => r.data)
export const activateUser = (userId: string) => api.patch(`/admin/users/${userId}/activate`).then(r => r.data)
export const suspendOrg = (orgId: string) => api.patch(`/admin/orgs/${orgId}/suspend`).then(r => r.data)
export const activateOrg = (orgId: string) => api.patch(`/admin/orgs/${orgId}/activate`).then(r => r.data)
export const getFailedSubmissions = () => api.get("/admin/submissions/failed").then(r => r.data)
export const retrySubmission = (id: string) => api.patch(`/admin/submissions/${id}/retry`).then(r => r.data)
export const getAuditLogs = () => api.get("/admin/audit-logs").then(r => r.data)

export const getAdminUserDetail = (userId: string) => api.get(`/admin/users/${userId}`).then(r => r.data)
export const getAdminOrgDetail = (orgId: string) => api.get(`/admin/orgs/${orgId}`).then(r => r.data)
export const getAdminAssessments = () => api.get("/admin/assessments").then(r => r.data)
export const getAdminAssessmentDetail = (id: string) => api.get(`/admin/assessments/${id}`).then(r => r.data)
export const getAdminSubmissions = () => api.get("/admin/submissions").then(r => r.data)

export const getAdminPublicQuestions = () => api.get("/admin/public-questions").then(r => r.data)
export const createAdminPublicQuestion = (data: any) => api.post("/admin/public-questions", data).then(r => r.data)
export const togglePublicQuestion = (id: string) => api.patch(`/admin/public-questions/${id}/toggle`).then(r => r.data)

export const getAdminPublicQuestionDetail = (id: string) => api.get(`/admin/public-questions/${id}`).then(r => r.data)
export const updateAdminPublicQuestion = (id: string, data: any) => api.put(`/admin/public-questions/${id}`, data).then(r => r.data)

export const releaseResults = (orgId: string, assessmentId: string) =>
  api.patch('/orgs/' + orgId + '/assessments/' + assessmentId + '/release-results').then(r => r.data)

export const previewAssessment = (orgId: string, assessmentId: string) =>
  api.get('/orgs/' + orgId + '/assessments/' + assessmentId + '/preview').then(r => r.data)

export const addIntegrityNote = (orgId: string, assessmentId: string, eventId: string, notes: string) =>
  api.patch('/orgs/' + orgId + '/assessments/' + assessmentId + '/integrity/' + eventId + '/note', { notes }).then(r => r.data)


export const getUserDrafts = (assessmentId: string, userId: string) =>
  api.get('/drafts/user/' + assessmentId + '/' + userId).then(r => r.data)
