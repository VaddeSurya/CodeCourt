import { Route } from "react-router-dom"
import Home from "../pages/Home"
import Compiler from "../pages/Compiler"
import ProblemPage from "../pages/ProblemPage"

export default function PublicRoutes() {
  return (
    <>
      <Route path="/" element={<Home />} />
      <Route path="/compiler" element={<Compiler />} />
      <Route path="/problem/:id" element={<ProblemPage />} />
    </>
  )
}
