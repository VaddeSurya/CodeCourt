import { useState, useEffect } from "react"

export default function ConnectionBanner() {
  const [offline, setOffline] = useState(!navigator.onLine)

  useEffect(() => {
    const goOffline = () => setOffline(true)
    const goOnline = () => setOffline(false)
    window.addEventListener("offline", goOffline)
    window.addEventListener("online", goOnline)
    return () => {
      window.removeEventListener("offline", goOffline)
      window.removeEventListener("online", goOnline)
    }
  }, [])

  if (!offline) return null

  return (
    <div className="bg-red-600 text-white text-center py-2 text-sm font-medium animate-pulse">
      Connection Lost — Your code is saved locally. Reconnect to sync.
    </div>
  )
}
