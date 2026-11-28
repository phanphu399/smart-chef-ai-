import { Outlet } from "react-router";
import axios from "axios";
import { Sidebar } from "../components/Sidebar";
import { TopBar } from "../components/TopBar";

axios.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      localStorage.removeItem("access_token");
      if (window.location.pathname !== '/auth') {
        alert("Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại để tiếp tục.");
        window.location.href = "/auth"; 
      }
    }
    return Promise.reject(error);
  }
);

export function RootLayout() {
  return (
    <div className="font-sans min-h-screen bg-[#0B0E14] text-[#F1F5F9] relative overflow-x-hidden selection:bg-amber-400 selection:text-black">
      {/* Ambient Warm Culinary Lighting Orbs */}
      <div className="fixed top-[-10%] right-[-5%] w-[650px] h-[650px] rounded-full bg-amber-500/8 blur-[150px] pointer-events-none z-0" />
      <div className="fixed bottom-[-10%] left-[18%] w-[550px] h-[550px] rounded-full bg-emerald-500/6 blur-[150px] pointer-events-none z-0" />

      <Sidebar />
      <div className="ml-64 flex flex-col min-h-screen relative z-10">
        <TopBar />
        <main className="flex-1 relative">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
