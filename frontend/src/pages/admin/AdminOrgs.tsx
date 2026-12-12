import { getAdminOrgDetail, suspendOrg, activateOrg } from "../../services/api"

interface Props {
  orgs: any[]
  onReload: () => void
  onShowDetail: (detail: any, type: string) => void
}

export default function AdminOrgs({ orgs, onReload, onShowDetail }: Props) {
  async function showOrg(id: string) {
    try { onShowDetail(await getAdminOrgDetail(id), "org") } catch {}
  }

  return (
    <table className="w-full bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm">
      <thead><tr className="bg-gray-50 text-left text-xs text-gray-500 uppercase">
        <th className="px-4 py-3">Name</th><th className="px-4 py-3">Members</th><th className="px-4 py-3">Questions</th>
        <th className="px-4 py-3">Assessments</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Actions</th>
      </tr></thead>
      <tbody>{orgs.map((o: any) => (
        <tr key={o.id} className="border-t hover:bg-gray-50">
          <td className="px-4 py-3 text-sm text-blue-600 cursor-pointer hover:underline" onClick={() => showOrg(o.id)}>{o.name}</td>
          <td className="px-4 py-3 text-sm">{o.memberCount}</td>
          <td className="px-4 py-3 text-sm">{o.questionCount}</td>
          <td className="px-4 py-3 text-sm">{o.assessmentCount}</td>
          <td className="px-4 py-3"><span className={`text-xs px-2 py-0.5 rounded ${o.status === "active" ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>{o.status}</span></td>
          <td className="px-4 py-3">{o.status === "active"
            ? <button onClick={async () => { await suspendOrg(o.id); onReload() }} className="text-red-500 text-xs">Suspend</button>
            : <button onClick={async () => { await activateOrg(o.id); onReload() }} className="text-green-600 text-xs">Activate</button>
          }</td>
        </tr>
      ))}</tbody>
    </table>
  )
}
