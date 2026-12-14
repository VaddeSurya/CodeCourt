export const STATUS_STYLES: Record<string, string> = {
  draft: "bg-yellow-50 text-yellow-700 border-yellow-200",
  published: "bg-green-50 text-green-700 border-green-200",
  closed: "bg-red-50 text-red-700 border-red-200",
  active: "bg-green-100 text-green-700",
  suspended: "bg-red-100 text-red-700",
  accepted: "bg-green-100 text-green-700",
  wrong_answer: "bg-red-100 text-red-700",
  error: "bg-red-100 text-red-700",
  queued: "bg-yellow-100 text-yellow-700",
}

export const ROLE_STYLES: Record<string, string> = {
  owner: "bg-purple-50 text-purple-700 border-purple-200",
  author: "bg-blue-50 text-blue-700 border-blue-200",
  reviewer: "bg-gray-100 text-gray-600 border-gray-200",
}

export const DIFFICULTY_STYLES: Record<string, string> = {
  easy: "bg-green-50 text-green-700",
  medium: "bg-yellow-50 text-yellow-700",
  hard: "bg-red-50 text-red-700",
}

export const LANGUAGES = ["python", "javascript", "typescript", "cpp", "c", "java", "csharp", "go", "rust", "php"]

export const LANGUAGE_VERSIONS: Record<string, string> = {
  python: "Python 3.14",
  javascript: "Node.js 24",
  typescript: "TypeScript (Deno)",
  cpp: "C++ (G++ 15)",
  c: "C (GCC 15)",
  java: "Java (OpenJDK 25)",
  csharp: "C# (.NET 10)",
  go: "Go 1.26",
  rust: "Rust 1.93",
  php: "PHP 8.5",
}
