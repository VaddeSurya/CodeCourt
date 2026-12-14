export default function LanguageSelector({ language, onChange }: { language: string; onChange: (l: string) => void }) {
  return (
    <select value={language} onChange={(e) => onChange(e.target.value)} className="border p-1 rounded text-sm">
      <option value="python">Python 3.14</option>
      <option value="javascript">Node.js 24</option>
      <option value="typescript">TypeScript (Deno)</option>
      <option value="cpp">C++ (G++ 15)</option>
      <option value="c">C (GCC 15)</option>
      <option value="java">Java (OpenJDK 25)</option>
      <option value="csharp">C# (.NET 10)</option>
      <option value="go">Go 1.26</option>
      <option value="rust">Rust 1.93</option>
      <option value="php">PHP 8.5</option>
    </select>
  )
}
