import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getHistory, labels } from "@/api/endpoints";
import { HistoryItem } from "@/types/api";
import "./history.css";

export function HistoryPage() {
  const nav = useNavigate();
  const [items, setItems] = useState<HistoryItem[] | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        setErr(null);
        setItems(await getHistory());
      } catch (e: any) {
        setErr(e?.response?.data?.message || e?.message || "Failed to load history");
      }
    })();
  }, []);

  function onRowClick(x: HistoryItem) {
    // ✅ đã kết thúc -> review, chưa kết thúc -> resume
    if (x.finishedAtUtc) nav(`/review/${x.id}`);
    else nav(`/game/${x.id}`);
  }

  return (
    <div className="container">
      <h1 className="h1">History</h1>

      {err && (
        <div className="egAlert">
          <b>Lỗi:</b> {err}
        </div>
      )}

      {items === null ? (
        <div className="card">Đang tải…</div>
      ) : items.length === 0 ? (
        <div className="card">Chưa có phiên chơi nào.</div>
      ) : (
        <div className="card">
          <table className="egTable">
            <thead>
              <tr>
                <th style={{ width: 70 }}>STT</th>
                <th style={{ width: 220 }}>Thời gian</th>
                <th>Topic</th>
                <th style={{ width: 90 }}>Level</th>
                <th style={{ width: 140 }}>Mode</th>
                <th style={{ width: 100 }}>Score</th>
                <th style={{ width: 150 }}>Trạng thái</th>
              </tr>
            </thead>

            <tbody>
              {items.map((x, idx) => {
                const isFinished = !!x.finishedAtUtc;

                return (
                  <tr
                    key={x.id}
                    className={isFinished ? "" : "rowActive"}
                    onClick={() => onRowClick(x)}
                    title={isFinished ? "Bấm để xem lại" : "Bấm để làm tiếp"}
                  >
                    <td className="tdCenter">{idx + 1}</td>

                    <td>
                      <div className="tdPrimary">
                        {new Date(x.startedAtUtc).toLocaleString()}
                      </div>
                      <div className="tdSecondary">
                        {x.finishedAtUtc
                          ? `Kết thúc: ${new Date(x.finishedAtUtc).toLocaleString()}`
                          : "Kết thúc: —"}
                      </div>
                    </td>

                    <td className="tdPrimary">{x.topic}</td>
                    <td className="tdCenter">{labels.level(x.level)}</td>
                    <td className="tdCenter">{labels.mode(x.mode)}</td>
                    <td className="tdCenter tdScore">{x.totalScore}</td>

                    <td className="tdCenter">
                      <span className={"statusBadge " + (isFinished ? "done" : "open")}>
                        {isFinished ? "Đã kết thúc" : "Chưa kết thúc"}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          <div className="small muted" style={{ marginTop: 12 }}>
            • Bấm vào dòng <b>Chưa kết thúc</b> để làm tiếp • Bấm vào dòng <b>Đã kết thúc</b> để xem lại
          </div>
        </div>
      )}
    </div>
  );
}