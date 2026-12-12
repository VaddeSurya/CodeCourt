import { Route } from "react-router-dom"
import ProtectedRoute from "./ProtectedRoute"
import OrgList from "../pages/org/OrgList"
import OrgDashboard from "../pages/org/OrgDashboard"
import QuestionEditor from "../pages/org/QuestionEditor"
import AssessmentEditor from "../pages/org/AssessmentEditor"
import CandidateResults from "../pages/org/CandidateResults"
import AssessmentPreview from "../pages/org/AssessmentPreview"

export default function OrgRoutes() {
  return (
    <>
      <Route path="/orgs" element={<ProtectedRoute><OrgList /></ProtectedRoute>} />
      <Route path="/org/:orgId" element={<ProtectedRoute><OrgDashboard /></ProtectedRoute>} />
      <Route path="/org/:orgId/questions/new" element={<ProtectedRoute><QuestionEditor /></ProtectedRoute>} />
      <Route path="/org/:orgId/questions/:questionId" element={<ProtectedRoute><QuestionEditor /></ProtectedRoute>} />
      <Route path="/org/:orgId/assessments/new" element={<ProtectedRoute><AssessmentEditor /></ProtectedRoute>} />
      <Route path="/org/:orgId/assessments/:assessmentId" element={<ProtectedRoute><AssessmentEditor /></ProtectedRoute>} />
      <Route path="/org/:orgId/assessments/:assessmentId/preview" element={<ProtectedRoute><AssessmentPreview /></ProtectedRoute>} />
      <Route path="/org/:orgId/assessments/:assessmentId/results/:userId" element={<ProtectedRoute><CandidateResults /></ProtectedRoute>} />
    </>
  )
}
