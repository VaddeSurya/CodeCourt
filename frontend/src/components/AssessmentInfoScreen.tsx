import { effectiveDurationMinutes } from "../utils/formatters"

interface Props {
  info: any
  onStart: () => void
  starting: boolean
}

export default function AssessmentInfoScreen({ info, onStart, starting }: Props) {
  if (!info || !info.assessment) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-gray-500">Loading assessment info...</p>
      </div>
    )
  }

  const a = info.assessment
  const now = new Date()
  const windowOpen = !a.windowStart || now >= new Date(a.windowStart)
  const windowClosed = a.windowEnd && now > new Date(a.windowEnd)

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="max-w-lg w-full mx-4">
        <div className="bg-white border rounded-lg shadow-sm p-6">
          {a.orgName && <p className="text-sm text-blue-500 mb-1">{a.orgName}</p>}
          <h1 className="text-2xl font-bold text-gray-800 mb-4">{a.title}</h1>
          {a.description && <p className="text-sm text-gray-600 mb-4">{a.description}</p>}

          <div className="border rounded-lg divide-y mb-4">
            <div className="flex justify-between px-4 py-2.5">
              <span className="text-sm text-gray-500">Questions</span>
              <span className="text-sm font-semibold">{info.questionCount}</span>
            </div>
            <div className="flex justify-between px-4 py-2.5">
              <span className="text-sm text-gray-500">Total Marks</span>
              <span className="text-sm font-semibold">{info.totalMarks}</span>
            </div>
            <div className="flex justify-between px-4 py-2.5">
              <span className="text-sm text-gray-500">Duration</span>
              <span className="text-sm font-semibold">{effectiveDurationMinutes(a)} minutes</span>
            </div>
            <div className="flex justify-between px-4 py-2.5">
              <span className="text-sm text-gray-500">Languages</span>
              <span className="text-sm font-semibold">{info.languages?.join(", ") || "All"}</span>
            </div>
            {a.windowStart && (
              <div className="flex justify-between px-4 py-2.5">
                <span className="text-sm text-gray-500">{a.scheduleMode === "flexible" ? "Open From" : "Start Time"}</span>
                <span className="text-sm font-semibold">{new Date(a.windowStart).toLocaleString()}</span>
              </div>
            )}
            {a.windowEnd && (
              <div className="flex justify-between px-4 py-2.5">
                <span className="text-sm text-gray-500">{a.scheduleMode === "flexible" ? "Open Until" : "End Time"}</span>
                <span className="text-sm font-semibold">{new Date(a.windowEnd).toLocaleString()}</span>
              </div>
            )}
            <div className="flex justify-between px-4 py-2.5">
              <span className="text-sm text-gray-500">Scoring</span>
              <span className="text-sm font-semibold">Best submission per question</span>
            </div>
          </div>

          {(a.clipboardRestricted || a.tabSwitchDetection) && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 mb-4">
              <p className="text-sm font-semibold text-yellow-800 mb-1">Integrity Controls</p>
              {a.clipboardRestricted && <p className="text-xs text-yellow-700">• Copy, cut, and paste are restricted in the code editor</p>}
              {a.tabSwitchDetection && <p className="text-xs text-yellow-700">• Switching away from this tab will be detected and recorded</p>}
            </div>
          )}

          {a.scheduleMode === "fixed" ? (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
              <p className="text-xs font-semibold text-blue-800 mb-1">Important: This is a fixed-time assessment</p>
              <ul className="text-xs text-blue-700 list-disc ml-4 space-y-0.5">
                <li>Your timer ends exactly at {a.windowEnd ? new Date(a.windowEnd).toLocaleString() : "the scheduled end time"}, no matter when you start.</li>
                <li>Starting late means you get less time — start as close to the beginning as possible.</li>
              </ul>
            </div>
          ) : (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
              <p className="text-xs font-semibold text-blue-800 mb-1">Important: This is a flexible-time assessment</p>
              <ul className="text-xs text-blue-700 list-disc ml-4 space-y-0.5">
                <li>You can click Begin anytime between {a.windowStart ? new Date(a.windowStart).toLocaleString() : "now"} and {a.windowEnd ? new Date(a.windowEnd).toLocaleString() : "the deadline"}.</li>
                <li>Once you click Begin, you get the full {a.durationMinutes} minutes, even if that runs past the Open Until time.</li>
                <li>If you do not start before Open Until, you will not be able to start at all.</li>
              </ul>
            </div>
          )}

          <div className="bg-gray-50 border rounded-lg p-3 mb-5">
            <p className="text-xs text-gray-500 mb-1">• The timer starts when you click "Begin Assessment"</p>
            <p className="text-xs text-gray-500 mb-1">• You can switch between questions and resubmit until the deadline</p>
            <p className="text-xs text-gray-500 mb-1">• Your highest-scoring submission per question counts</p>
            <p className="text-xs text-gray-500">• A refresh will restore your saved work and timer</p>
          </div>

          {windowClosed ? (
            <p className="text-center text-red-500 text-sm font-medium">Assessment window has closed.</p>
          ) : !windowOpen ? (
            <p className="text-center text-yellow-600 text-sm font-medium">Assessment hasn't opened yet. Opens at {new Date(a.windowStart).toLocaleString()}</p>
          ) : (
            <button onClick={onStart} disabled={starting}
              className="w-full bg-green-600 text-white py-3 rounded-lg font-semibold hover:bg-green-700 disabled:opacity-50 transition-colors">
              {starting ? "Starting..." : info.alreadyStarted ? "Continue Assessment" : "Begin Assessment"}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
