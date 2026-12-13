import { Routes, Route } from "react-router-dom"
import PublicRoutes from "./PublicRoutes"
import AuthRoutes from "./AuthRoutes"
import OrgRoutes from "./OrgRoutes"
import AssessmentRoutes from "./AssessmentRoutes"
import AdminRoutes from "./AdminRoutes"
import NotFound from "../pages/NotFound"

export default function AppRoutes() {
  return (
    <Routes>
      {PublicRoutes()}
      {AuthRoutes()}
      {OrgRoutes()}
      {AssessmentRoutes()}
      {AdminRoutes()}
      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}
