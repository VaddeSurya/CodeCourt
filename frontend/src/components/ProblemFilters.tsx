interface ProblemFiltersProps {
  search: string
  onSearchChange: (value: string) => void
  difficulty: string
  onDifficultyChange: (value: string) => void
  selectedTag: string
  onTagChange: (value: string) => void
  allTags: string[]
  completionFilter: string
  onCompletionChange: (value: string) => void
  showCompletion: boolean
  totalCount: number
  filteredCount: number
}

export default function ProblemFilters({
  search, onSearchChange, difficulty, onDifficultyChange,
  selectedTag, onTagChange, allTags,
  completionFilter, onCompletionChange, showCompletion,
  totalCount, filteredCount,
}: ProblemFiltersProps) {
  return (
    <div className="bg-white border border-gray-200 rounded-xl px-5 py-3 mb-4 flex items-center gap-3 shadow-sm">
      <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
      </svg>
      <input type="text" placeholder="Search problems..." value={search} onChange={(e) => onSearchChange(e.target.value)}
        className="border-none px-2 py-1.5 text-sm w-56 focus:outline-none bg-transparent" />
      <div className="w-px h-6 bg-gray-200"></div>
      <select value={difficulty} onChange={(e) => onDifficultyChange(e.target.value)} className="border-none px-2 py-1.5 rounded text-sm bg-transparent focus:outline-none text-gray-600">
        <option value="all">All Levels</option>
        <option value="easy">Easy</option>
        <option value="medium">Medium</option>
        <option value="hard">Hard</option>
      </select>
      <div className="w-px h-6 bg-gray-200"></div>
      <select value={selectedTag} onChange={(e) => onTagChange(e.target.value)} className="border-none px-2 py-1.5 rounded text-sm bg-transparent focus:outline-none text-gray-600 capitalize">
        <option value="all">All Topics</option>
        {allTags.map((tag) => <option key={tag} value={tag} className="capitalize">{tag}</option>)}
      </select>
      {showCompletion && (
        <>
          <div className="w-px h-6 bg-gray-200"></div>
          <select value={completionFilter} onChange={(e) => onCompletionChange(e.target.value)} className="border-none px-2 py-1.5 rounded text-sm bg-transparent focus:outline-none text-gray-600">
            <option value="all">All Status</option>
            <option value="solved">Solved</option>
            <option value="unsolved">Unsolved</option>
          </select>
        </>
      )}
      <span className="text-xs text-gray-400 ml-auto">{filteredCount} of {totalCount}</span>
    </div>
  )
}
