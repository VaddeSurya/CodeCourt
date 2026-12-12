export default function LanguageSelector({ language, onChange }: { language: string; onChange: (l: string) => void }) {
  return (
    <select value={language} onChange={(e) => onChange(e.target.value)} className="border p-1 rounded text-sm">
      <option value="python">Python 3.12</option>
      <option value="javascript">Node.js 20</option>
      <option value="cpp">C++ (GCC 14)</option>
      <option value="java">Java 21</option>
    </select>
  )
}
