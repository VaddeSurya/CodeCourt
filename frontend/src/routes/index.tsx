import { Routes } from "react-router-dom"
import PublicRoutes from "./PublicRoutes"
import AuthRoutes from "./AuthRoutes"
import OrgRoutes from "./OrgRoutes"
import AssessmentRoutes from "./AssessmentRoutes"
import AdminRoutes from "./AdminRoutes"

export default function AppRoutes() {
  return (
    <Routes>
      {PublicRoutes()}
      {AuthRoutes()}
      {OrgRoutes()}
      {AssessmentRoutes()}
      {AdminRoutes()}
    </Routes>
  )
}
