import { getAdminUserDetail, suspendUser, activateUser } from "../../services/api"

interface Props {
  users: any[]
  onReload: () => void
  onShowDetail: (detail: any, type: string) => void
}

export default function AdminUsers({ users, onReload, onShowDetail }: Props) {
  async function showUser(id: string) {
    try { onShowDetail(await getAdminUserDetail(id), "user") } catch {}
  }

  return (
    <table className="w-full bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm">
      <thead><tr className="bg-gray-50 text-left text-xs text-gray-500 uppercase">
        <th className="px-4 py-3">Name</th><th className="px-4 py-3">Email</th><th className="px-4 py-3">Orgs</th>
        <th className="px-4 py-3">Submissions</th><th className="px-4 py-3">Attempts</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Actions</th>
      </tr></thead>
      <tbody>{users.map((u: any) => (
        <tr key={u.id} className="border-t hover:bg-gray-50">
          <td className="px-4 py-3 text-sm text-blue-600 cursor-pointer hover:underline" onClick={() => showUser(u.id)}>{u.name} {u.is_admin && "⭐"}</td>
          <td className="px-4 py-3 text-sm text-gray-500">{u.email}</td>
          <td className="px-4 py-3 text-sm">{u.orgCount}</td>
          <td className="px-4 py-3 text-sm">{u.submissionCount}</td>
          <td className="px-4 py-3 text-sm">{u.attemptCount}</td>
          <td className="px-4 py-3"><span className={`text-xs px-2 py-0.5 rounded ${(u.status || "active") === "active" ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>{u.status || "active"}</span></td>
          <td className="px-4 py-3">{!u.is_admin && ((u.status || "active") === "active"
            ? <button onClick={async () => { await suspendUser(u.id); onReload() }} className="text-red-500 text-xs">Suspend</button>
            : <button onClick={async () => { await activateUser(u.id); onReload() }} className="text-green-600 text-xs">Activate</button>
          )}</td>
        </tr>
      ))}</tbody>
    </table>
  )
}
