import { Route } from "react-router-dom"
import ProtectedRoute from "./ProtectedRoute"
import MyAssessments from "../pages/MyAssessments"
import AssessmentResults from "../pages/AssessmentResults"
import TakeAssessment from "../pages/TakeAssessment"

export default function AssessmentRoutes() {
  return (
    <>
      <Route path="/my-assessments" element={<ProtectedRoute><MyAssessments /></ProtectedRoute>} />
      <Route path="/my-assessments/:assessmentId/results" element={<ProtectedRoute><AssessmentResults /></ProtectedRoute>} />
      <Route path="/assessment/:assessmentId" element={<ProtectedRoute><TakeAssessment /></ProtectedRoute>} />
    </>
  )
}
