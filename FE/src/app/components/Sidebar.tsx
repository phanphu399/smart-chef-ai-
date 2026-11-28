import { Link, useLocation } from "react-router";
import { Upload, Image as ImageIcon, History, HelpCircle, CalendarDays, UserCircle, ChefHat, Sparkles } from "lucide-react";
import { motion } from "framer-motion";

export function Sidebar() {
  const location = useLocation();

  const navItems = [
    { name: "Nhận diện thực phẩm", path: "/", icon: Upload },
    { name: "Sáng tạo công thức", path: "/recipes", icon: ImageIcon },
    { name: "Lịch sử phân tích", path: "/history", icon: History },
    { name: "Lộ trình dinh dưỡng", path: "/meal-plan", icon: CalendarDays },
    { name: "Hồ sơ cá nhân", path: "/profile", icon: UserCircle },
    { name: "Thông tin hệ thống", path: "/about", icon: HelpCircle },
  ];

  const isActive = (path: string) => (path === "/" ? location.pathname === "/" : location.pathname.startsWith(path));

  return (
    <aside className="fixed left-0 top-0 h-screen w-64 bg-[#0a0c10]/95 backdrop-blur-xl border-r border-white/10 flex flex-col justify-between z-40">
      <div>
        <div className="p-6 pb-4 border-b border-white/5">
          <Link to="/" className="flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-400 to-emerald-400 flex items-center justify-center text-black group-hover:scale-105 transition-transform duration-300 shadow-lg shadow-amber-500/20">
              <ChefHat className="w-6 h-6 stroke-[2.2]" />
            </div>
            <div>
              <span className="text-lg font-black tracking-tight text-white">SmartChef<span className="text-amber-400">AI</span></span>
              <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider">Kitchen Vision</p>
            </div>
          </Link>
        </div>

        <nav className="px-3 pt-6 space-y-1 overflow-y-auto">
          <p className="px-4 text-[11px] font-bold text-zinc-500 mb-3 uppercase tracking-wider">Thực đơn</p>
          {navItems.map((item) => {
            const active = isActive(item.path);
            return (
              <Link key={item.path} to={item.path} className="block outline-none">
                <div
                  className={`relative flex items-center gap-3 px-3.5 py-3 rounded-xl transition-all duration-200 ${
                    active
                      ? "bg-amber-400/15 text-amber-300 font-bold border border-amber-400/30 shadow-md shadow-amber-500/5"
                      : "text-zinc-400 hover:bg-white/5 hover:text-white font-medium"
                  }`}
                >
                  <item.icon className={`w-4 h-4 transition-colors ${active ? "text-amber-400" : "text-zinc-500"}`} />
                  <span className="text-xs">{item.name}</span>
                  {active && (
                    <motion.div
                      layoutId="sidebar-active"
                      className="absolute left-0 top-1/4 bottom-1/4 w-1 bg-amber-400 rounded-r-full"
                    />
                  )}
                </div>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Bottom Model Badge */}
      <div className="p-4 m-3 rounded-2xl bg-gradient-to-br from-white/[0.04] to-transparent border border-white/5 text-xs">
        <div className="flex items-center gap-1.5 text-emerald-400 font-bold mb-1">
          <Sparkles className="w-3.5 h-3.5" />
          <span>YOLOv8 Active</span>
        </div>
        <p className="text-[11px] text-zinc-400 leading-tight">
          65 nhãn nông sản • mAP50: 76.3%
        </p>
      </div>
    </aside>
  );
}
