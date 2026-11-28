import { Link, useLocation } from "react-router";
import { Upload, History, HelpCircle, UserCircle, ChefHat, Sparkles } from "lucide-react";
import { motion } from "framer-motion";

export function Sidebar() {
  const location = useLocation();

  const navItems = [
    { name: "Quét & Gợi ý món", path: "/", icon: Upload },
    { name: "Lịch sử nấu ăn", path: "/history", icon: History },
    { name: "Hồ sơ dinh dưỡng", path: "/profile", icon: UserCircle },
    { name: "Thông tin hệ thống", path: "/about", icon: HelpCircle },
  ];

  const isActive = (path: string) => (path === "/" ? location.pathname === "/" : location.pathname.startsWith(path));

  return (
    <aside className="fixed left-0 top-0 h-screen w-64 bg-[#0E121A]/95 backdrop-blur-2xl border-r border-white/[0.08] flex flex-col justify-between z-40">
      <div>
        {/* Brand Header */}
        <div className="p-6 pb-5 border-b border-white/[0.06]">
          <Link to="/" className="flex items-center gap-3.5 group">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-amber-500 via-amber-400 to-amber-300 flex items-center justify-center text-black group-hover:scale-105 transition-transform duration-300 shadow-lg shadow-amber-500/25">
              <ChefHat className="w-6 h-6 stroke-[2.2]" />
            </div>
            <div>
              <span className="text-lg font-black tracking-tight text-white font-display">
                SmartChef<span className="text-amber-400 ml-0.5">AI</span>
              </span>
              <p className="text-[10px] text-zinc-400 font-semibold tracking-wider uppercase">
                Culinary Vision AI
              </p>
            </div>
          </Link>
        </div>

        {/* Navigation Items */}
        <nav className="px-3 pt-6 space-y-1.5 overflow-y-auto">
          <p className="px-3.5 text-[10px] font-bold text-zinc-500 mb-2 uppercase tracking-widest">
            Chức năng chính
          </p>
          {navItems.map((item) => {
            const active = isActive(item.path);
            return (
              <Link key={item.path} to={item.path} className="block outline-none">
                <div
                  className={`relative flex items-center gap-3 px-3.5 py-3 rounded-xl transition-all duration-200 ${
                    active
                      ? "bg-gradient-to-r from-amber-500/15 to-amber-500/5 text-amber-400 font-bold border border-amber-500/30 shadow-sm shadow-amber-500/10"
                      : "text-zinc-400 hover:bg-white/[0.04] hover:text-white font-medium"
                  }`}
                >
                  <item.icon className={`w-4 h-4 transition-colors ${active ? "text-amber-400" : "text-zinc-400"}`} />
                  <span className="text-xs">{item.name}</span>
                  {active && (
                    <motion.div
                      layoutId="sidebar-active"
                      className="absolute left-0 top-1/4 bottom-1/4 w-1 bg-amber-400 rounded-r-full shadow-sm shadow-amber-400"
                    />
                  )}
                </div>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Model Engine Badge */}
      <div className="p-4 m-3.5 rounded-2xl bg-[#141824] border border-white/[0.08] shadow-md">
        <div className="flex items-center justify-between mb-1.5">
          <div className="flex items-center gap-1.5 text-emerald-400 font-bold text-xs">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
            </span>
            <span>YOLOv8 Engine</span>
          </div>
          <span className="text-[10px] font-mono text-zinc-400 bg-white/5 px-1.5 py-0.5 rounded">
            v8.0.x
          </span>
        </div>
        <p className="text-[11px] text-zinc-300 leading-snug">
          65 nhãn nông sản • mAP50: <strong className="text-amber-400">76.3%</strong>
        </p>
      </div>
    </aside>
  );
}
