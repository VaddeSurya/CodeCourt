import { BrowserRouter, useLocation } from "react-router-dom"
import { SocketProvider } from "./context/SocketContext"
import { AuthProvider } from "./context/AuthContext"
import Navbar from "./components/Navbar"
import AppRoutes from "./routes"

function Layout() {
  const location = useLocation()
  const hideNavbar = location.pathname.startsWith("/assessment/")

  return (
    <>
      {!hideNavbar && <Navbar />}
      <AppRoutes />
    </>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <SocketProvider>
        <BrowserRouter>
          <Layout />
        </BrowserRouter>
      </SocketProvider>
    </AuthProvider>
  )
}
