import { Link } from "react-router-dom"

interface Problem { id: string; title: string; difficulty: string; tags: string[] }
interface ProblemTableProps { problems: Problem[]; solvedIds: string[]; isLoggedIn: boolean; onTagClick: (tag: string) => void }

const difficultyStyle: Record<string, string> = {
  easy: "bg-green-100 text-green-700",
  medium: "bg-yellow-100 text-yellow-700",
  hard: "bg-red-100 text-red-700",
}

export default function ProblemTable({ problems, solvedIds, isLoggedIn, onTagClick }: ProblemTableProps) {
  return (
    <div className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm">
      <table className="w-full">
        <thead>
          <tr className="bg-gray-50 text-left text-xs text-gray-500 uppercase tracking-wider">
            <th className="px-5 py-3.5 w-12"></th>
            <th className="px-5 py-3.5">Title</th>
            <th className="px-5 py-3.5 w-52">Tags</th>
            <th className="px-5 py-3.5 w-28 text-right">Difficulty</th>
          </tr>
        </thead>
        <tbody>
          {problems.map((p, index) => (
            <tr key={p.id} className={`border-t border-gray-100 hover:bg-blue-50 transition-colors ${index % 2 === 0 ? "bg-white" : "bg-gray-50/50"}`}>
              <td className="px-5 py-4 text-center">
                {isLoggedIn && solvedIds.includes(p.id)
                  ? <span className="text-green-500 text-lg">✓</span>
                  : <span className="text-gray-300 text-lg">○</span>
                }
              </td>
              <td className="px-5 py-4">
                <Link to={`/problem/${p.id}`} className="text-gray-800 hover:text-blue-600 font-medium">{p.title}</Link>
              </td>
              <td className="px-5 py-4">
                <div className="flex gap-1.5 flex-wrap">
                  {(p.tags || []).map((tag) => (
                    <span key={tag} onClick={() => onTagClick(tag)}
                      className="text-xs bg-blue-50 text-blue-600 px-2 py-0.5 rounded-full cursor-pointer hover:bg-blue-100 capitalize transition-colors"
                    >{tag}</span>
                  ))}
                </div>
              </td>
              <td className="px-5 py-4 text-right">
                <span className={`text-xs font-semibold px-3 py-1 rounded-full ${difficultyStyle[p.difficulty] || ""}`}>
                  {p.difficulty}
                </span>
              </td>
            </tr>
          ))}
          {problems.length === 0 && (
            <tr><td colSpan={4} className="px-5 py-10 text-center text-gray-400">No problems match your filters.</td></tr>
          )}
        </tbody>
      </table>
    </div>
  )
}
