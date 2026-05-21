import { useEffect, useMemo, useState } from 'react'
import {
  adminApproveAiContent,
  adminCreateTopic,
  adminDeleteTopic,
  adminGenerateQuiz,
  adminListAiContent,
  getTopics,
  labels
} from '@/api/endpoints'
import type { CefrLevel, PendingAiContentResponse, ReviewStatus, TopicResponse } from '@/types/api'
import { api } from '@/api/client'

type UserRole = 0 | 1 // 0=Learner, 1=Admin (khớp labels.role)
type AdminUserDto = {
  id: string
  fullName: string
  email: string
  role: UserRole
  level: CefrLevel
  xp: number
  createdAtUtc: string
}

export function AdminPage() {
  const [topics, setTopics] = useState<TopicResponse[]>([])

  const [newName, setNewName] = useState('')
  const [newDesc, setNewDesc] = useState('')
  const [msg, setMsg] = useState<string | null>(null)
  const [err, setErr] = useState<string | null>(null)

  // AI content
  const [status, setStatus] = useState<ReviewStatus>(0)
  const [list, setList] = useState<PendingAiContentResponse[] | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)

  // Generate
  const [genTopicId, setGenTopicId] = useState<string>('')
  const [genLevel, setGenLevel] = useState<CefrLevel>(0)
  const [genCount, setGenCount] = useState(5)
  const [busyGen, setBusyGen] = useState(false)

  // Users management
  const [users, setUsers] = useState<AdminUserDto[] | null>(null)
  const [userRoleFilter, setUserRoleFilter] = useState<'learner' | 'admin' | 'all'>('learner')
  const [userQuery, setUserQuery] = useState('')
  const [busyUserId, setBusyUserId] = useState<string | null>(null)

  async function reloadList(s: ReviewStatus = status) {
    try {
      setErr(null)
      setList(await adminListAiContent(s))
    } catch (e: any) {
      setErr(e?.response?.data?.message || e?.message || 'Failed to load AI content')
    }
  }

  async function reloadUsers(role = userRoleFilter, q = userQuery) {
    try {
      setErr(null)
      setUsers(null)
      const { data } = await api.get('/api/admin/users', { params: { role, q: q || undefined } })
      setUsers(data)
    } catch (e: any) {
      setErr(e?.response?.data?.message || e?.message || 'Failed to load users')
      setUsers([])
    }
  }

  async function deleteTopic(id: string, name: string) {
    const ok = window.confirm(`Bạn có chắc chắn muốn xóa topic "${name}" không? Các nội dung trước đó vẫn được giữ lịch sử.`)
    if (!ok) return

    setErr(null)
    setMsg(null)
    try {
      await adminDeleteTopic(id)
      setMsg(`Đã xoá topic: ${name}`)
      // Reload topics
      const t = await getTopics()
      setTopics(t)
      if (genTopicId === id && t.length > 0) setGenTopicId(t[0].id)
    } catch (e: any) {
      setErr(e?.response?.data?.message || e?.message || 'Delete topic failed')
    }
  }

  useEffect(() => {
    ;(async () => {
      try {
        const t = await getTopics()
        setTopics(t)
        setGenTopicId(t[0]?.id || '')
      } catch (e: any) {
        setErr(e?.response?.data?.message || e?.message || 'Failed to load topics')
      }
      await reloadList(0)
      await reloadUsers('learner', '')
    })()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function createTopic() {
    setMsg(null)
    setErr(null)
    try {
      const res = await adminCreateTopic({ name: newName, description: newDesc || undefined })
      setMsg(`Đã tạo topic: ${res.id}`)
      setNewName('')
      setNewDesc('')
      const t = await getTopics()
      setTopics(t)
      if (!genTopicId) setGenTopicId(t[0]?.id || '')
    } catch (e: any) {
      setErr(e?.response?.data?.message || e?.message || 'Create topic failed')
    }
  }

  async function approve(id: string) {
    setBusyId(id)
    setErr(null)
    try {
      await adminApproveAiContent(id)
      await reloadList(status)
    } catch (e: any) {
      setErr(e?.response?.data?.message || e?.message || 'Approve failed')
    } finally {
      setBusyId(null)
    }
  }

  async function reject(id: string) {
    setBusyId(id)
    setErr(null)
    try {
      const { adminRejectAiContent } = await import('@/api/endpoints')
      await adminRejectAiContent(id)
      await reloadList(status)
    } catch (e: any) {
      setErr(e?.response?.data?.message || e?.message || 'Reject failed')
    } finally {
      setBusyId(null)
    }
  }

  async function generateQuiz() {
    if (!genTopicId) return
    setBusyGen(true)
    setMsg(null)
    setErr(null)
    try {
      const res = await adminGenerateQuiz({ topicId: genTopicId, level: genLevel, count: genCount })
      setMsg(`Đã generate AI content: ${res.id} (status=${res.status})`)
      await reloadList(status)
    } catch (e: any) {
      setErr(e?.response?.data?.message || e?.message || 'Generate failed')
    } finally {
      setBusyGen(false)
    }
  }

  const filteredUsers = useMemo(() => {
    if (!users) return null
    return users
  }, [users])

  async function setUserRole(userId: string, role: UserRole) {
    setBusyUserId(userId)
    setErr(null)
    setMsg(null)
    try {
      await api.put(`/api/admin/users/${userId}/role`, { role })
      setMsg('Đã cập nhật role.')
      await reloadUsers()
    } catch (e: any) {
      setErr(e?.response?.data?.message || e?.message || 'Update role failed')
    } finally {
      setBusyUserId(null)
    }
  }

  async function setUserLevel(userId: string, level: CefrLevel) {
    setBusyUserId(userId)
    setErr(null)
    setMsg(null)
    try {
      await api.put(`/api/admin/users/${userId}/level`, { level })
      setMsg('Đã cập nhật level.')
      await reloadUsers()
    } catch (e: any) {
      setErr(e?.response?.data?.message || e?.message || 'Update level failed')
    } finally {
      setBusyUserId(null)
    }
  }

  async function resetUserPassword(userId: string, email: string) {
    const newPassword = window.prompt(`Nhập mật khẩu mới cho ${email}:`)
    if (!newPassword) return

    setBusyUserId(userId)
    setErr(null)
    setMsg(null)
    try {
      await api.post(`/api/admin/users/${userId}/reset-password`, { newPassword })
      setMsg('Đã reset mật khẩu.')
    } catch (e: any) {
      setErr(e?.response?.data?.message || e?.message || 'Reset password failed')
    } finally {
      setBusyUserId(null)
    }
  }

  async function deleteUser(userId: string, email: string) {
    const ok = window.confirm(`Xoá user ${email}?`)
    if (!ok) return

    setBusyUserId(userId)
    setErr(null)
    setMsg(null)
    try {
      await api.delete(`/api/admin/users/${userId}`)
      setMsg('Đã xoá user.')
      await reloadUsers()
    } catch (e: any) {
      setErr(e?.response?.data?.message || e?.message || 'Delete user failed')
    } finally {
      setBusyUserId(null)
    }
  }

  return (
    <div className="container">
      <h1 className="h1">Admin</h1>

      {msg && (
        <div className="card" style={{ borderColor: '#cfe7d1', background: '#f4fff5' }}>
          {msg}
        </div>
      )}
      {err && (
        <div className="card" style={{ borderColor: '#f1c0c0', background: '#fff5f5' }}>
          <b>Lỗi:</b> {err}
        </div>
      )}

      {/* USERS */}
      <div className="card" style={{ marginTop: 12 }}>
        <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
          <b>Quản lý người học</b>
          <div className="row" style={{ gap: 10 }}>
            <div>
              <div className="label">Role</div>
              <select
                className="select"
                value={userRoleFilter}
                onChange={async (e) => {
                  const v = e.target.value as 'learner' | 'admin' | 'all'
                  setUserRoleFilter(v)
                  await reloadUsers(v, userQuery)
                }}
              >
                <option value="learner">Learner</option>
                <option value="admin">Admin</option>
                <option value="all">All</option>
              </select>
            </div>
            <div>
              <div className="label">Tìm</div>
              <input
                className="input"
                value={userQuery}
                onChange={(e) => setUserQuery(e.target.value)}
                placeholder="email hoặc họ tên…"
                style={{ width: 220 }}
              />
            </div>
            <button className="btn secondary" onClick={() => reloadUsers(userRoleFilter, userQuery)}>
              Search
            </button>
            <button className="btn secondary" onClick={() => reloadUsers(userRoleFilter, userQuery)}>
              Refresh
            </button>
          </div>
        </div>

        <div className="hr" />

        {filteredUsers === null ? (
          <div>Đang tải…</div>
        ) : filteredUsers.length === 0 ? (
          <div className="muted">Không có user nào.</div>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Created</th>
                <th>Họ tên</th>
                <th>Email</th>
                <th>Role</th>
                <th>Level</th>
                <th>XP</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.map((u) => (
                <tr key={u.id}>
                  <td className="small">{new Date(u.createdAtUtc).toLocaleString()}</td>
                  <td>{u.fullName}</td>
                  <td>{u.email}</td>
                  <td>
                    <span className="badge">{labels.role(u.role)}</span>
                  </td>
                  <td>
                    <span className="badge">{labels.level(u.level)}</span>
                  </td>
                  <td>{u.xp}</td>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    <div className="row">
                      <button
                        className="btn secondary"
                        disabled={busyUserId === u.id}
                        onClick={() => setUserRole(u.id, u.role === 1 ? 0 : 1)}
                        title="Toggle role"
                      >
                        {u.role === 1 ? 'Set Learner' : 'Set Admin'}
                      </button>

                      <button
                        className="btn secondary"
                        disabled={busyUserId === u.id}
                        onClick={() => setUserLevel(u.id, u.level === 0 ? 1 : 0)}
                        title="Toggle level"
                      >
                        {u.level === 0 ? 'Set B1' : 'Set A2'}
                      </button>

                      <button
                        className="btn secondary"
                        disabled={busyUserId === u.id}
                        onClick={() => resetUserPassword(u.id, u.email)}
                      >
                        Reset PW
                      </button>

                      <button
                        className="btn secondary"
                        disabled={busyUserId === u.id}
                        onClick={() => deleteUser(u.id, u.email)}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

      
      </div>

      {/* TOPIC + AI */}
      <div className="row" style={{ alignItems: 'stretch', marginTop: 12 }}>
        <div className="card" style={{ flex: '1 1 360px' }}>
          <b>Tạo topic</b>
          <div className="hr" />
          <div style={{ marginBottom: 10 }}>
            <div className="label">Tên</div>
            <input className="input" value={newName} onChange={(e) => setNewName(e.target.value)} />
          </div>
          <div style={{ marginBottom: 10 }}>
            <div className="label">Mô tả</div>
            <input className="input" value={newDesc} onChange={(e) => setNewDesc(e.target.value)} />
          </div>
          <button className="btn" disabled={!newName.trim()} onClick={createTopic}>
            Create
          </button>
          
          <div className="hr" style={{ margin: '20px 0 10px 0' }} />
          <b>Danh sách Topic</b>
          <div style={{ maxHeight: 220, overflowY: 'auto', marginTop: 10 }}>
            {topics.length === 0 ? (
              <div className="muted small">Không có topic nào.</div>
            ) : (
              <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                {topics.map(t => (
                  <li key={t.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid #f1f5f9' }}>
                    <div>
                      <div style={{ fontSize: 14 }}><b>{t.name}</b></div>
                      {t.description && <div className="small muted" style={{ fontSize: 12 }}>{t.description}</div>}
                    </div>
                    <button 
                      className="btn secondary" 
                      style={{ padding: '4px 8px', fontSize: 12, color: '#dc2626', borderColor: '#fca5a5' }} 
                      onClick={() => deleteTopic(t.id, t.name)}
                    >
                      Xóa
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="card" style={{ flex: '1 1 360px' }}>
          <b>Generate quiz (AI)</b>
          <div className="hr" />
          <div style={{ marginBottom: 10 }}>
            <div className="label">Topic</div>
            <select className="select" value={genTopicId} onChange={(e) => setGenTopicId(e.target.value)}>
              {topics.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>
          <div className="row">
            <div style={{ flex: '1 1 120px' }}>
              <div className="label">Level</div>
              <select
                className="select"
                value={genLevel}
                onChange={(e) => setGenLevel(Number(e.target.value) as CefrLevel)}
              >
                <option value={0}>A2</option>
                <option value={1}>B1</option>
              </select>
            </div>
            <div style={{ flex: '1 1 120px' }}>
              <div className="label">Count</div>
              <input
                className="input"
                type="number"
                min={1}
                max={20}
                value={genCount}
                onChange={(e) => setGenCount(Number(e.target.value) || 5)}
              />
            </div>
          </div>
          <button className="btn" disabled={busyGen || !genTopicId} onClick={generateQuiz} style={{ marginTop: 10 }}>
            {busyGen ? 'Generating…' : 'Generate'}
          </button>
         
        </div>
      </div>

      {/* AI REVIEW */}
      <div className="card" style={{ marginTop: 12 }}>
        <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
          <b>AI Content review</b>
          <div className="row">
            <div>
              <div className="label">Status</div>
              <select
                className="select"
                value={status}
                onChange={async (e) => {
                  const s = Number(e.target.value) as ReviewStatus
                  setStatus(s)
                  await reloadList(s)
                }}
              >
                <option value={0}>Pending</option>
                <option value={1}>Approved</option>
                <option value={2}>Rejected</option>
              </select>
            </div>
            <button className="btn secondary" onClick={() => reloadList(status)}>
              Refresh
            </button>
          </div>
        </div>

        <div className="hr" />

        {list === null ? (
          <div>Đang tải…</div>
        ) : list.length === 0 ? (
          <div className="muted">Không có item nào.</div>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Created</th>
                <th>Topic</th>
                <th>Level</th>
                <th>Type</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {list.map((x) => (
                <tr key={x.id}>
                  <td className="small">{new Date(x.createdAtUtc).toLocaleString()}</td>
                  <td>{x.topicName}</td>
                  <td>{labels.level(x.level)}</td>
                  <td>{x.type === 0 ? 'Quiz' : 'Dialogue'}</td>
                  <td>
                    <span className="badge">{x.status === 0 ? 'Pending' : x.status === 1 ? 'Approved' : 'Rejected'}</span>
                  </td>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    {status === 0 ? (
                      <div className="row">
                        <button className="btn" disabled={busyId === x.id} onClick={() => approve(x.id)}>
                          Approve
                        </button>
                        <button className="btn secondary" disabled={busyId === x.id} onClick={() => reject(x.id)}>
                          Reject
                        </button>
                      </div>
                    ) : (
                      <span className="small" style={{ fontFamily: 'monospace' }}>
                        {x.id.slice(0, 8)}…
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

      
      </div>
    </div>
  )
}
