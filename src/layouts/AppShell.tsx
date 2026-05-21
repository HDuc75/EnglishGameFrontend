import { Outlet } from "react-router-dom";
import Sidebar from "@/components/Sidebar";
import { DictionaryPopup } from "@/components/DictionaryPopup";
import "./appShell.css";

export default function AppShell() {
  return (
    <div className="appShell">
      <aside className="appSidebar">
        <Sidebar />
      </aside>

      <main className="appMain">
        <div className="appMainInner">
          <Outlet />
        </div>
      </main>
      
      {/* Global Dictionary Tooltip */}
      <DictionaryPopup />
    </div>
  );
}
