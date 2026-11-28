import { useState, useEffect, useRef } from "react";
import { Search, User, LogOut, LogIn, Bookmark, ShieldCheck } from "lucide-react";
import { useNavigate } from "react-router";
import { motion, AnimatePresence } from "framer-motion";
import api from "../../service/api";

export function TopBar() {
  const navigate = useNavigate();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [username, setUsername] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const token = localStorage.getItem("access_token");
    setIsLoggedIn(!!token);

    if (token) {
      api.get("/auth/me")
        .then((res) => setUsername(res.data.username || ""))
        .catch(() => {});
    }

    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSearch = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
      setSearchQuery("");
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("access_token");
    setIsLoggedIn(false);
    setIsMenuOpen(false);
    navigate("/auth");
  };

  return (
    <header className="sticky top-0 z-30 w-full h-16 flex items-center justify-between px-8 bg-[#0B0E14]/85 backdrop-blur-xl border-b border-white/[0.08]">
      {/* Search Bar */}
      <div className="flex-1 max-w-xl">
        <div className="relative group flex items-center">
          <Search className="absolute left-3.5 w-4 h-4 text-zinc-500 group-focus-within:text-amber-400 transition-colors" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={handleSearch}
            placeholder="Tìm kiếm công thức nấu ăn, mẹo bếp hoặc nguyên liệu..."
            className="w-full bg-[#131722] border border-white/[0.08] focus:border-amber-500/40 focus:bg-[#161B28] rounded-xl pl-10 pr-16 py-2 transition-all outline-none text-xs text-zinc-100 placeholder:text-zinc-500"
          />
          <div className="absolute right-2.5 flex items-center gap-1 px-1.5 py-0.5 bg-white/5 border border-white/5 rounded-md pointer-events-none text-zinc-500 text-[10px] font-mono">
            ↵ Enter
          </div>
        </div>
      </div>

      {/* User Actions */}
      <div className="flex items-center gap-3 pl-6" ref={menuRef}>
        <div className="relative">
          {isLoggedIn ? (
            <button
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="flex items-center gap-2.5 px-3 py-1.5 rounded-full bg-[#141824] hover:bg-[#1A2030] border border-white/[0.08] hover:border-amber-500/30 transition-all text-xs text-zinc-200"
            >
              <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-amber-500 to-amber-300 text-black font-bold text-xs flex items-center justify-center">
                {username ? username.charAt(0).toUpperCase() : <User className="w-3.5 h-3.5" />}
              </div>
              <span className="font-semibold hidden sm:inline">{username || "Tài khoản"}</span>
            </button>
          ) : (
            <button
              onClick={() => navigate("/auth")}
              className="flex items-center gap-2 px-4 py-2 rounded-full bg-amber-500 hover:bg-amber-400 text-black text-xs font-bold transition-all shadow-md shadow-amber-500/20"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Đăng nhập</span>
            </button>
          )}

          {/* Dropdown Menu */}
          <AnimatePresence>
            {isMenuOpen && isLoggedIn && (
              <motion.div
                initial={{ opacity: 0, y: 8, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.95 }}
                className="absolute right-0 mt-2.5 w-52 bg-[#121620] border border-white/10 rounded-2xl p-1.5 shadow-2xl z-50"
              >
                <div className="px-3 py-2 border-b border-white/5 mb-1">
                  <p className="text-[10px] uppercase tracking-wider text-zinc-400 font-bold">Đang đăng nhập</p>
                  <p className="text-xs font-bold text-white truncate">{username}</p>
                </div>

                <button
                  onClick={() => {
                    setIsMenuOpen(false);
                    navigate("/profile");
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-zinc-300 hover:text-white hover:bg-white/5 transition-all text-xs font-medium"
                >
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <span>Hồ sơ & Kiêng kỵ</span>
                </button>

                <button
                  onClick={() => {
                    setIsMenuOpen(false);
                    navigate("/profile");
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-zinc-300 hover:text-white hover:bg-white/5 transition-all text-xs font-medium"
                >
                  <Bookmark className="w-4 h-4 text-amber-400" />
                  <span>Món ăn yêu thích</span>
                </button>

                <div className="my-1 border-t border-white/5" />

                <button
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-rose-400 hover:bg-rose-500/10 transition-all text-xs font-medium"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Đăng xuất</span>
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  );
}
