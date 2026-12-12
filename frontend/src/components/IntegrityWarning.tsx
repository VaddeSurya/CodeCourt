import { useEffect, useState } from "react"

interface Props {
  type: "clipboard" | "tab_return"
  awaySeconds?: number
  onClose: () => void
}

export default function IntegrityWarning({ type, awaySeconds, onClose }: Props) {
  const [visible, setVisible] = useState(true)

  useEffect(() => {
    const t = setTimeout(() => { setVisible(false); onClose() }, 5000)
    return () => clearTimeout(t)
  }, [])

  if (!visible) return null

  return (
    <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 bg-red-600 text-white px-6 py-3 rounded-lg shadow-lg flex items-center gap-3 animate-pulse">
      {type === "clipboard" && (
        <>
          <span className="text-xl">⚠</span>
          <div>
            <p className="font-semibold text-sm">Clipboard restricted</p>
            <p className="text-xs opacity-80">Copy, cut, and paste are disabled during this assessment.</p>
          </div>
        </>
      )}
      {type === "tab_return" && (
        <>
          <span className="text-xl">⚠</span>
          <div>
            <p className="font-semibold text-sm">Tab switch detected</p>
            <p className="text-xs opacity-80">You left this tab for {awaySeconds}s. This event has been recorded.</p>
          </div>
        </>
      )}
      <button onClick={() => { setVisible(false); onClose() }} className="ml-4 text-white/70 hover:text-white text-lg">×</button>
    </div>
  )
}
