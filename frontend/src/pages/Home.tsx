import { useEffect, useState } from "react"
import { getQuestions, getSolvedIds, getDashboardStats, getRecentSubmissions } from "../services/api"
import { useAuth } from "../context/AuthContext"
import StatsBar from "../components/StatsBar"
import RecentActivity from "../components/RecentActivity"
import ProblemFilters from "../components/ProblemFilters"
import ProblemTable from "../components/ProblemTable"

export default function Home() {
  const { user } = useAuth()
  const [allProblems, setAllProblems] = useState<any[]>([])
  const [solvedIds, setSolvedIds] = useState<string[]>([])
  const [stats, setStats] = useState<any>(null)
  const [recentSubmissions, setRecentSubmissions] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [difficulty, setDifficulty] = useState("all")
  const [completionFilter, setCompletionFilter] = useState("all")
  const [selectedTag, setSelectedTag] = useState("all")

  useEffect(() => { getQuestions().then(setAllProblems).finally(() => setLoading(false)) }, [])

  useEffect(() => {
    if (!user) { setSolvedIds([]); setStats(null); setRecentSubmissions([]); return }
    getSolvedIds().then(setSolvedIds).catch(() => {})
    getDashboardStats().then(setStats).catch(() => {})
    getRecentSubmissions().then(setRecentSubmissions).catch(() => {})
  }, [user])

  const allTags = [...new Set(allProblems.flatMap((p: any) => p.tags || []))].sort()

  const filteredProblems = allProblems.filter((p: any) => {
    if (search && !p.title.toLowerCase().includes(search.toLowerCase())) return false
    if (difficulty !== "all" && p.difficulty !== difficulty) return false
    if (completionFilter === "solved" && !solvedIds.includes(p.id)) return false
    if (completionFilter === "unsolved" && solvedIds.includes(p.id)) return false
    if (selectedTag !== "all" && !(p.tags || []).includes(selectedTag)) return false
    return true
  })

  if (loading) return <div className="flex items-center justify-center min-h-[50vh]"><div className="text-gray-400">Loading problems...</div></div>

  return (
    <div className="min-h-screen bg-gray-50">
      {user && stats ? (
        <div className="bg-gradient-to-br from-gray-900 via-blue-900 to-gray-900 text-white px-6 py-10">
          <div className="max-w-7xl mx-auto">
            <h1 className="text-2xl font-bold mb-1">Welcome back, {user.name}</h1>
            <p className="text-blue-200 mb-6">Keep up the momentum. Here's your progress.</p>
            <div className="grid grid-cols-3 gap-4">
              <div className="bg-white/10 backdrop-blur-sm border border-white/10 rounded-xl p-6 text-center">
                <p className="text-4xl font-bold text-green-400">{stats.totalSolved}</p>
                <p className="text-sm text-gray-300 mt-2">Problems Solved</p>
              </div>
              <div className="bg-white/10 backdrop-blur-sm border border-white/10 rounded-xl p-6 text-center">
                <p className="text-4xl font-bold text-blue-400">{stats.totalAttempted}</p>
                <p className="text-sm text-gray-300 mt-2">Problems Attempted</p>
              </div>
              <div className="bg-white/10 backdrop-blur-sm border border-white/10 rounded-xl p-6 text-center">
                <p className="text-4xl font-bold text-purple-400">{stats.totalSubmissions}</p>
                <p className="text-sm text-gray-300 mt-2">Total Submissions</p>
              </div>
            </div>
          </div>
        </div>
      ) : !user ? (
        <div className="bg-gradient-to-br from-gray-900 via-blue-900 to-gray-900 text-white px-6 py-16">
          <div className="max-w-7xl mx-auto text-center">
            <div className="bg-blue-600 text-white w-16 h-16 rounded-2xl flex items-center justify-center text-3xl font-bold mx-auto mb-6">CC</div>
            <h1 className="text-4xl font-bold mb-3">Master Coding Challenges</h1>
            <p className="text-blue-200 text-lg max-w-2xl mx-auto">Practice problems, take timed assessments, and track your progress. Built for students, interviewers, and coding enthusiasts.</p>
            <div className="flex gap-3 justify-center mt-8">
              <a href="/register" className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-medium transition">Get Started Free</a>
              <a href="/compiler" className="bg-white/10 hover:bg-white/20 text-white px-6 py-3 rounded-lg font-medium transition border border-white/20">Try Compiler</a>
            </div>
          </div>
        </div>
      ) : null}

      <div className="max-w-7xl mx-auto px-6 py-8">
        {user && <RecentActivity submissions={recentSubmissions} />}

        <ProblemFilters
          search={search} onSearchChange={setSearch}
          difficulty={difficulty} onDifficultyChange={setDifficulty}
          selectedTag={selectedTag} onTagChange={setSelectedTag} allTags={allTags}
          completionFilter={completionFilter} onCompletionChange={setCompletionFilter}
          showCompletion={!!user}
          totalCount={allProblems.length} filteredCount={filteredProblems.length}
        />

        <ProblemTable
          problems={filteredProblems}
          solvedIds={solvedIds}
          isLoggedIn={!!user}
          onTagClick={setSelectedTag}
        />
      </div>
    </div>
  )
}
