import { createContext, useContext, useEffect, useState } from "react"
import { io, Socket } from "socket.io-client"
import { useAuth } from "./AuthContext"

interface SocketContextType {
  socket: Socket | null
  notifications: Notification[]
  clearNotifications: () => void
}

interface Notification {
  id: string
  type: string
  message: string
  data?: any
  time: Date
}

const SocketContext = createContext<SocketContextType>({
  socket: null, notifications: [], clearNotifications: () => {}
})

export function SocketProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth()
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [socketReady, setSocketReady] = useState<Socket | null>(null)

  useEffect(() => {
    if (!user) return

    const s = io(import.meta.env.VITE_API_URL || "http://localhost:3000", { withCredentials: true, transports: ["websocket"] })

    s.on("connect", () => {
      s.emit("join", user.id)
      setSocketReady(s)
    })

    // Invitation received
    s.on("invitation", (data) => {
      setNotifications(prev => [...prev, {
        id: Date.now().toString(),
        type: "invitation",
        message: `You've been invited to "${data.assessmentTitle}". Click to attend.`,
        data,
        time: new Date()
      }])
    })

    // Added to org
    s.on("org-added", (data) => {
      setNotifications(prev => [...prev, {
        id: Date.now().toString(),
        type: "org-added",
        message: `You've been added to "${data.orgName}" as ${data.role}`,
        data,
        time: new Date()
      }])
    })

    // Feature: New member joined org
    s.on("member-joined", (data) => {
      setNotifications(prev => [...prev, {
        id: Date.now().toString(),
        type: "member-joined",
        message: `${data.name} joined as ${data.role}`,
        data,
        time: new Date()
      }])
    })

    // Feature 3: Results released
    s.on("results-released", (data) => {
      setNotifications(prev => [...prev, {
        id: Date.now().toString(),
        type: "results-released",
        message: "Results for " + data.assessmentTitle + " have been released!",
        data,
        time: new Date()
      }])
    })

    // Feature 4: Question added to live assessment
    s.on("question-added", (data) => {
      setNotifications(prev => [...prev, {
        id: Date.now().toString(),
        type: "question-added",
        message: "A new question was added to " + data.assessmentTitle,
        data,
        time: new Date()
      }])
    })

    // Feature 5: Submission judged
    s.on("submission-judged", (data) => {
      setNotifications(prev => [...prev, {
        id: Date.now().toString(),
        type: "submission-judged",
        message: `Submission judged: ${data.passed}/${data.total} passed`,
        data,
        time: new Date()
      }])
    })



    return () => { s.disconnect(); setSocketReady(null) }
  }, [user])

  function clearNotifications() { setNotifications([]) }

  return (
    <SocketContext.Provider value={{ socket: socketReady, notifications, clearNotifications }}>
      {children}
    </SocketContext.Provider>
  )
}

export const useSocket = () => useContext(SocketContext)
