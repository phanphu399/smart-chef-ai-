import { useState, FormEvent } from "react";
import { useNavigate } from "react-router";
import api from "../../service/api";
import { User, Lock, Loader2, AlertCircle, ChefHat } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { AnimatedPage } from "../components/AnimatedPage";

export function AuthPage() {
  const navigate = useNavigate();
  const [isLoginMode, setIsLoginMode] = useState(true);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);
    if (!username || !password) {
      setError("Vui lòng điền đủ thông tin.");
      setIsLoading(false);
      return;
    }

    try {
      if (isLoginMode) {
        const formData = new URLSearchParams();
        formData.append("username", username);
        formData.append("password", password);
        const res = await api.post("/auth/login", formData, {
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
        });
        localStorage.setItem("access_token", res.data.access_token);
        navigate("/");
      } else {
        if (password !== confirmPassword) {
          setError("Mật khẩu xác nhận không khớp.");
          setIsLoading(false);
          return;
        }
        await api.post("/auth/register", { username, password });
        const formData = new URLSearchParams();
        formData.append("username", username);
        formData.append("password", password);
        const loginRes = await api.post("/auth/login", formData, {
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
        });
        localStorage.setItem("access_token", loginRes.data.access_token);
        navigate("/profile");
      }
    } catch (err: any) {
      setError(err.response?.data?.detail || "Lỗi kết nối máy chủ.");
    } finally {
      setIsLoading(false);
    }
  };

  const toggleMode = () => {
    setIsLoginMode(!isLoginMode);
    setError(null);
    setPassword("");
    setConfirmPassword("");
  };

  return (
    <AnimatedPage>
      <div className="min-h-screen flex items-center justify-center bg-[#0B0E14] p-6 text-[#F1F5F9] font-sans relative overflow-hidden">
        {/* Ambient Glow */}
        <div className="fixed top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 bg-amber-500/10 blur-[130px] pointer-events-none" />

        <div className="w-full max-w-[420px] relative z-10">
          <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="text-center mb-8">
            <div className="w-14 h-14 bg-gradient-to-tr from-amber-500 via-amber-400 to-amber-300 rounded-2xl flex items-center justify-center mx-auto mb-4 text-black shadow-lg shadow-amber-500/25">
              <ChefHat className="w-7 h-7 stroke-[2.2]" />
            </div>
            <h1 className="text-3xl font-black tracking-tight mb-1 text-white font-display">
              {isLoginMode ? "Đăng nhập SmartChef" : "Tạo tài khoản mới"}
            </h1>
            <p className="text-zinc-400 text-xs">
              Trợ lý nhận diện nguyên liệu & gợi ý thực đơn thông minh
            </p>
          </motion.div>

          <div className="bg-[#121620] border border-white/[0.08] rounded-3xl p-8 shadow-2xl backdrop-blur-xl">
            <AnimatePresence mode="wait">
              <motion.form
                key={isLoginMode ? "login" : "reg"}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.25 }}
                onSubmit={handleSubmit}
                className="space-y-4"
              >
                {error && (
                  <div className="p-3.5 bg-rose-500/10 border border-rose-500/25 rounded-2xl flex items-center gap-2.5 text-rose-300 text-xs mb-4">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <p>{error}</p>
                  </div>
                )}

                <div className="relative group">
                  <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500 group-focus-within:text-amber-400 transition-colors" />
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Tên đăng nhập"
                    className="w-full bg-[#161B28] border border-white/10 rounded-2xl py-3 pl-11 pr-4 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-amber-400/50 transition-all"
                  />
                </div>

                <div className="relative group">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500 group-focus-within:text-amber-400 transition-colors" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Mật khẩu"
                    className="w-full bg-[#161B28] border border-white/10 rounded-2xl py-3 pl-11 pr-4 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-amber-400/50 transition-all"
                  />
                </div>

                {!isLoginMode && (
                  <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="relative group overflow-hidden">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500 group-focus-within:text-amber-400 transition-colors" />
                    <input
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Xác nhận mật khẩu"
                      className="w-full bg-[#161B28] border border-white/10 rounded-2xl py-3 pl-11 pr-4 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-amber-400/50 transition-all"
                    />
                  </motion.div>
                )}

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-3.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black font-bold rounded-2xl mt-4 transition-all flex items-center justify-center gap-2 disabled:opacity-50 text-xs uppercase tracking-wider shadow-lg shadow-amber-500/20 hover:scale-[1.01] active:scale-[0.99]"
                >
                  {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                  {isLoginMode ? "Đăng nhập ngay" : "Tạo tài khoản"}
                </button>
              </motion.form>
            </AnimatePresence>

            <div className="mt-6 text-center pt-4 border-t border-white/5">
              <button onClick={toggleMode} className="text-xs text-zinc-400 hover:text-white transition-colors">
                {isLoginMode ? "Chưa có tài khoản? " : "Đã có tài khoản? "}
                <span className="font-bold text-amber-400 hover:underline ml-1">
                  {isLoginMode ? "Đăng ký ngay" : "Đăng nhập"}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </AnimatedPage>
  );
}
