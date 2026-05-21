import { useEffect, useState } from "react";
import { getLeaderboard, labels, type LeaderboardRow } from "@/api/endpoints";
import type { CefrLevel } from "@/types/api";
import "./leaderboard.css";

export function LeaderboardPage() {
  const [rows, setRows] = useState<LeaderboardRow[] | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const [levelFilter, setLevelFilter] = useState<"all" | CefrLevel>("all");

  useEffect(() => {
    (async () => {
      try {
        setErr(null);
        setRows(null);
        const data = await getLeaderboard({ top: 50, level: levelFilter });
        setRows(data);
      } catch (e: any) {
        setErr(e?.response?.data?.message || e?.message || "Không tải được bảng xếp hạng");
        setRows([]);
      }
    })();
  }, [levelFilter]);

  return (
    <div className="container">
      <div className="lbHead">
        <h1 className="h1">Bảng xếp hạng</h1>

        <div className="lbFilter">
          <div className="label">Level</div>
          <select
            className="select"
            value={String(levelFilter)}
            onChange={(e) =>
              setLevelFilter(e.target.value === "all" ? "all" : (Number(e.target.value) as CefrLevel))
            }
          >
            <option value="all">Tất cả</option>
            <option value="0">A2</option>
            <option value="1">B1</option>
          </select>
        </div>
      </div>

      {err && <div className="egAlert"><b>Lỗi:</b> {err}</div>}

      {rows === null ? (
        <div className="card">Đang tải…</div>
      ) : rows.length === 0 ? (
        <div className="card">Chưa có dữ liệu.</div>
      ) : (
        <div className="card">
          <table className="egTable">
            <thead>
              <tr>
                <th style={{ width: 90 }}>Hạng</th>
                <th>Người dùng</th>
                <th style={{ width: 140 }}>Vai trò</th>
                <th style={{ width: 110 }}>Level</th>
                <th style={{ width: 120 }}>XP</th>
                <th style={{ width: 140 }}>Tổng điểm</th>
                <th style={{ width: 160 }}>Số bài</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.userId} className={r.rank <= 3 ? "topRank" : ""}>
                  <td className="tdCenter tdRank">
                    {r.rank === 1 ? "🥇 1" : r.rank === 2 ? "🥈 2" : r.rank === 3 ? "🥉 3" : r.rank}
                  </td>
                  <td className="tdPrimary">{r.fullName}</td>
                  <td className="tdCenter">{labels.role(r.role)}</td>
                  <td className="tdCenter">{labels.level(r.level as any)}</td>
                  <td className="tdCenter">{r.xp}</td>
                  <td className="tdCenter tdScore">{r.totalScore}</td>
                  <td className="tdCenter">{r.completedSessions}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="small muted" style={{ marginTop: 12 }}>
            • Xếp theo <b>Tổng điểm</b> ↓, nếu bằng nhau thì theo <b>Số bài</b> ↓, sau đó theo <b>XP</b> ↓
          </div>
        </div>
      )}
    </div>
  );
}