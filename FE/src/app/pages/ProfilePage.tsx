import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import api from "../../service/api";
import {
  User,
  Dumbbell,
  Scale,
  Heart,
  Salad,
  Leaf,
  Plus,
  Loader2,
  Trash2,
  ChefHat,
  Clock,
  Flame,
  Check,
  LogOut,
  Sparkles,
  Bookmark,
  ShieldCheck,
  ChevronRight
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { ReactLenis } from "lenis/react";
import { AnimatedPage } from "../components/AnimatedPage";
import { ImageWithFallback } from "../components/imgFallBack/ImageWithFallback";
import { CookingModeModal } from "../components/CookingModeModal";
import { getFavorites, removeFavorite, FavoriteRecipe } from "../utils/favorites";

const DIET_OPTIONS = [
  { name: "Gym", label: "Tăng cơ / Gym", icon: Dumbbell, desc: "Giàu đạm (high-protein), hạn chế dầu mỡ" },
  { name: "Giảm cân", label: "Giảm cân / Calorie Deficit", icon: Scale, desc: "Kiểm soát lượng calo, giàu chất xơ" },
  { name: "Bệnh", label: "Ăn theo chỉ định bác sĩ", icon: Heart, desc: "Giảm muối, ít đường, thanh đạm" },
  { name: "Ăn lành mạnh", label: "Ăn lành mạnh (Clean Eating)", icon: Salad, desc: "Thực phẩm tươi, nguyên cám, ít chế biến" },
  { name: "Ăn chay", label: "Ăn chay (Vegetarian)", icon: Leaf, desc: "Hoàn toàn gốc thực vật, không thịt cá" },
];

export function ProfilePage() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<"preferences" | "favorites">("preferences");
  const [username, setUsername] = useState("");
  const [dietModes, setDietModes] = useState<string[]>([]);
  const [allergens, setAllergens] = useState<string[]>([]);
  const [allergenInput, setAllergenInput] = useState("");

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccessToast, setSaveSuccessToast] = useState(false);

  // Favorites state
  const [favorites, setFavorites] = useState<FavoriteRecipe[]>([]);
  const [selectedCookingRecipe, setSelectedCookingRecipe] = useState<any | null>(null);
  const [isCookingModalOpen, setIsCookingModalOpen] = useState(false);

  useEffect(() => {
    fetchProfile();
    loadFavorites();
  }, []);

  const fetchProfile = async () => {
    const token = localStorage.getItem("access_token");
    if (!token) {
      navigate("/auth");
      return;
    }
    try {
      const res = await api.get("/auth/me");
      setUsername(res.data.username);
      setDietModes(res.data.diet_modes || []);
      setAllergens(res.data.allergens || []);
    } catch (err: any) {
      if (err.response?.status === 401) {
        localStorage.removeItem("access_token");
        navigate("/auth");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const loadFavorites = () => {
    setFavorites(getFavorites());
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await api.put("/auth/me/preferences", { diet_modes: dietModes, allergens: allergens });
      setSaveSuccessToast(true);
      setTimeout(() => setSaveSuccessToast(false), 3000);
    } catch (err) {
      alert("Lỗi khi lưu thiết lập dinh dưỡng. Vui lòng thử lại.");
    } finally {
      setIsSaving(false);
    }
  };

  const toggleDiet = (mode: string) => {
    setDietModes((prev) =>
      prev.includes(mode) ? prev.filter((m) => m !== mode) : [...prev, mode]
    );
  };

  const addAllergen = () => {
    const trimmed = allergenInput.trim();
    if (trimmed && !allergens.includes(trimmed)) {
      setAllergens([...allergens, trimmed]);
      setAllergenInput("");
    }
  };

  const removeAllergen = (itemToRemove: string) => {
    setAllergens(allergens.filter((item) => item !== itemToRemove));
  };

  const handleRemoveFavorite = (name: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = removeFavorite(name);
    setFavorites(updated);
  };

  const handleOpenCooking = (recipe: any, e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedCookingRecipe(recipe);
    setIsCookingModalOpen(true);
  };

  const handleLogout = () => {
    if (window.confirm("Bạn có chắc chắn muốn đăng xuất tài khoản?")) {
      localStorage.removeItem("access_token");
      navigate("/auth");
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#0B0E14] flex flex-col justify-center items-center">
        <Loader2 className="w-8 h-8 text-amber-400 animate-spin mb-4" />
        <p className="text-zinc-400 text-xs font-medium">Đang tải hồ sơ dinh dưỡng...</p>
      </div>
    );
  }

  return (
    <ReactLenis root>
      <AnimatedPage>
        <div className="relative min-h-screen bg-[#0B0E14] text-[#F1F5F9] p-6 md:p-10 pb-36 font-sans">
          
          {/* Toast Notification */}
          <AnimatePresence>
            {saveSuccessToast && (
              <motion.div
                initial={{ opacity: 0, y: -20, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -20, scale: 0.9 }}
                className="fixed top-8 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-full bg-amber-500 text-black font-bold text-xs shadow-2xl flex items-center gap-2"
              >
                <Check className="w-4 h-4" /> Đã cập nhật thiết lập dinh dưỡng thành công!
              </motion.div>
            )}
          </AnimatePresence>

          <div className="max-w-4xl mx-auto pt-8">
            
            {/* Header / Profile Card */}
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-[#121620] border border-white/[0.08] rounded-3xl p-6 md:p-8 mb-8 shadow-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6"
            >
              <div className="flex items-center gap-5">
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-amber-500 to-amber-300 text-black font-black text-2xl flex items-center justify-center shrink-0 shadow-lg shadow-amber-500/20 font-display">
                  {username ? username.charAt(0).toUpperCase() : <User className="w-7 h-7" />}
                </div>

                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <h1 className="text-2xl font-bold tracking-tight text-white font-display">{username}</h1>
                    <span className="px-2.5 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 text-[10px] font-bold">
                      SMART CHEF PRO
                    </span>
                  </div>
                  <p className="text-zinc-400 text-xs">
                    Hồ sơ dinh dưỡng cá nhân hoá được áp dụng trực tiếp khi gợi ý thực đơn
                  </p>
                </div>
              </div>

              {/* Logout Button */}
              <button
                onClick={handleLogout}
                className="px-4 py-2 rounded-2xl bg-white/5 hover:bg-rose-500/10 border border-white/10 hover:border-rose-500/30 text-zinc-400 hover:text-rose-400 text-xs font-semibold transition-colors flex items-center gap-2 self-end md:self-auto"
                title="Đăng xuất"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Đăng xuất</span>
              </button>
            </motion.div>

            {/* Quick Stat Chips */}
            <div className="grid grid-cols-3 gap-4 mb-8">
              <div className="bg-[#121620] border border-white/[0.08] rounded-2xl p-4 text-center shadow-lg">
                <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-1">Chế độ ăn</p>
                <p className="text-xl font-black text-white">{dietModes.length}</p>
                <p className="text-[10px] text-amber-400 mt-0.5 font-medium">ưu tiên áp dụng</p>
              </div>

              <div className="bg-[#121620] border border-white/[0.08] rounded-2xl p-4 text-center shadow-lg">
                <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-1">Kiêng kỵ</p>
                <p className="text-xl font-black text-rose-400">{allergens.length}</p>
                <p className="text-[10px] text-zinc-400 mt-0.5">thực phẩm loại trừ</p>
              </div>

              <div className="bg-[#121620] border border-white/[0.08] rounded-2xl p-4 text-center shadow-lg">
                <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-1">Yêu thích</p>
                <p className="text-xl font-black text-amber-400">{favorites.length}</p>
                <p className="text-[10px] text-zinc-400 mt-0.5">món ăn đã bookmark</p>
              </div>
            </div>

            {/* Tab Switcher */}
            <div className="flex border-b border-white/10 mb-8">
              <button
                onClick={() => setActiveTab("preferences")}
                className={`pb-3 px-6 font-bold text-xs flex items-center gap-2 border-b-2 transition-all ${
                  activeTab === "preferences"
                    ? "border-amber-400 text-amber-400"
                    : "border-transparent text-zinc-400 hover:text-white"
                }`}
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Thiết lập dinh dưỡng & Kiêng kỵ</span>
              </button>

              <button
                onClick={() => setActiveTab("favorites")}
                className={`pb-3 px-6 font-bold text-xs flex items-center gap-2 border-b-2 transition-all ${
                  activeTab === "favorites"
                    ? "border-amber-400 text-amber-400"
                    : "border-transparent text-zinc-400 hover:text-white"
                }`}
              >
                <Bookmark className="w-4 h-4" />
                <span>Món ăn yêu thích ({favorites.length})</span>
              </button>
            </div>

            {/* TAB 1: PREFERENCES */}
            {activeTab === "preferences" && (
              <div className="space-y-8">
                
                {/* Section: Chế độ ăn ưu tiên */}
                <motion.div
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-[#121620] rounded-3xl p-6 md:p-8 border border-white/[0.08] shadow-xl"
                >
                  <div className="mb-6">
                    <h2 className="text-base font-bold text-white flex items-center gap-2 font-display">
                      <Sparkles className="w-4 h-4 text-amber-400" />
                      Chế độ ăn ưu tiên (Diet Modes)
                    </h2>
                    <p className="text-xs text-zinc-400 mt-1">
                      AI sẽ tính toán calo và nguyên liệu ưu tiên phù hợp với mục tiêu thể trạng của bạn.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    {DIET_OPTIONS.map((opt) => {
                      const Icon = opt.icon;
                      const active = dietModes.includes(opt.name);
                      return (
                        <button
                          key={opt.name}
                          type="button"
                          onClick={() => toggleDiet(opt.name)}
                          className={`p-4 rounded-2xl text-left transition-all border flex items-start gap-3.5 ${
                            active
                              ? "bg-amber-500/15 border-amber-500/40 text-white shadow-md shadow-amber-500/10 ring-1 ring-amber-500/30"
                              : "bg-[#161B28] border-white/5 text-zinc-400 hover:border-white/15 hover:text-white"
                          }`}
                        >
                          <div
                            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
                              active ? "bg-amber-400 text-black font-bold" : "bg-white/5 text-zinc-400"
                            }`}
                          >
                            <Icon className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-xs text-white">{opt.label}</span>
                              {active && (
                                <span className="text-[10px] text-amber-400 font-bold bg-amber-500/20 px-2 py-0.2 rounded-full">
                                  ✓ Đang chọn
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-zinc-400 mt-1 leading-snug">{opt.desc}</p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </motion.div>

                {/* Section: Danh sách kiêng kỵ / Dị ứng */}
                <motion.div
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 }}
                  className="bg-[#121620] rounded-3xl p-6 md:p-8 border border-white/[0.08] shadow-xl"
                >
                  <div className="mb-6">
                    <h2 className="text-base font-bold text-white flex items-center gap-2 font-display">
                      <ShieldCheck className="w-4 h-4 text-rose-400" />
                      Danh sách thực phẩm kiêng kỵ / Dị ứng
                    </h2>
                    <p className="text-xs text-zinc-400 mt-1">
                      Các nguyên liệu này sẽ bị loại trừ tuyệt đối khỏi gợi ý món ăn để đảm bảo an toàn.
                    </p>
                  </div>

                  <div className="flex gap-2.5 mb-4">
                    <input
                      type="text"
                      value={allergenInput}
                      onChange={(e) => setAllergenInput(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && addAllergen()}
                      placeholder="Nhập thực phẩm cần kiêng (VD: Đậu phộng, Tôm cua, Sữa bò, Trứng...)..."
                      className="flex-1 bg-[#0E121A] border border-white/10 rounded-2xl px-4 py-3 text-xs text-white placeholder-zinc-500 focus:border-amber-400 outline-none transition-colors"
                    />
                    <button
                      type="button"
                      onClick={addAllergen}
                      className="px-5 bg-white/10 hover:bg-amber-400 hover:text-black text-white rounded-2xl text-xs font-bold transition-all flex items-center gap-1.5"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Thêm</span>
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-2 min-h-[40px] items-center p-3 rounded-2xl bg-[#0E121A] border border-white/5">
                    {allergens.length === 0 ? (
                      <span className="text-zinc-500 text-xs italic">
                        Chưa có thực phẩm nào bị gắn cờ kiêng kỵ.
                      </span>
                    ) : (
                      <AnimatePresence>
                        {allergens.map((item) => (
                          <motion.span
                            key={item}
                            initial={{ opacity: 0, scale: 0.85 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.85 }}
                            className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-500/10 border border-rose-500/30 rounded-xl text-xs font-semibold text-rose-300"
                          >
                            <span>{item}</span>
                            <button
                              type="button"
                              onClick={() => removeAllergen(item)}
                              className="w-4 h-4 rounded-full hover:bg-rose-500/20 flex items-center justify-center text-rose-400 hover:text-white transition-colors"
                            >
                              ✕
                            </button>
                          </motion.span>
                        ))}
                      </AnimatePresence>
                    )}
                  </div>
                </motion.div>

                {/* Save Button */}
                <div className="flex justify-end pt-2">
                  <button
                    onClick={handleSave}
                    disabled={isSaving}
                    className="w-full md:w-auto px-8 py-3.5 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black font-bold text-xs uppercase tracking-wider transition-all shadow-lg shadow-amber-500/20 flex items-center justify-center gap-2 hover:scale-105 active:scale-95 disabled:opacity-50"
                  >
                    {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                    <span>{isSaving ? "Đang lưu cấu hình..." : "Lưu thiết lập dinh dưỡng"}</span>
                  </button>
                </div>
              </div>
            )}

            {/* TAB 2: FAVORITES */}
            {activeTab === "favorites" && (
              <div>
                {favorites.length === 0 ? (
                  <div className="text-center py-20 border border-white/[0.08] rounded-3xl bg-[#121620]">
                    <Bookmark className="w-10 h-10 text-zinc-600 mx-auto mb-3" />
                    <h3 className="text-base font-bold text-white mb-1 font-display">Chưa có món ăn yêu thích nào</h3>
                    <p className="text-xs text-zinc-400 max-w-sm mx-auto mb-6">
                      Khi xem gợi ý hoặc chi tiết món ăn, hãy bấm vào nút <strong>"Yêu thích" ❤️</strong> để lưu món ăn vào bộ sưu tập cá nhân này nhé!
                    </p>
                    <button
                      onClick={() => navigate("/")}
                      className="px-6 py-2.5 rounded-full bg-amber-500 text-black font-bold text-xs hover:bg-amber-400 transition-colors shadow-lg shadow-amber-500/20"
                    >
                      Khám phá món ngay
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {favorites.map((recipe) => (
                      <div
                        key={recipe.name}
                        onClick={() => navigate(`/recipe/${recipe.id}`, { state: { recipe } })}
                        className="bg-[#121620] border border-white/[0.08] hover:border-amber-500/40 rounded-3xl overflow-hidden cursor-pointer group transition-all flex flex-col justify-between hover:-translate-y-1 shadow-xl"
                      >
                        <div className="relative h-48 w-full">
                          <ImageWithFallback
                            src={recipe.image || ""}
                            alt={recipe.name}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-[#121620] via-transparent to-transparent opacity-90" />
                          
                          <button
                            onClick={(e) => handleRemoveFavorite(recipe.name, e)}
                            className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/60 hover:bg-rose-500/80 backdrop-blur-md border border-white/10 text-zinc-400 hover:text-white flex items-center justify-center transition-all"
                            title="Xóa khỏi yêu thích"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="p-5 flex-1 flex flex-col justify-between">
                          <div>
                            <h3 className="font-bold text-base text-white group-hover:text-amber-400 transition-colors mb-2 font-display">
                              {recipe.name}
                            </h3>

                            <div className="flex items-center gap-4 text-xs text-zinc-400 mb-4">
                              <span className="flex items-center gap-1">
                                <Flame className="w-3.5 h-3.5 text-orange-400" />
                                {recipe.calories} kcal
                              </span>
                              <span className="flex items-center gap-1">
                                <Clock className="w-3.5 h-3.5 text-amber-400" />
                                {recipe.cookTime || recipe.cookingTime || 20} phút
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 pt-3 border-t border-white/5">
                            <button
                              onClick={(e) => handleOpenCooking(recipe, e)}
                              className="flex-1 py-2 rounded-xl bg-amber-500/10 hover:bg-amber-400 hover:text-black border border-amber-500/30 text-amber-400 font-bold text-xs flex items-center justify-center gap-1.5 transition-all"
                            >
                              <ChefHat className="w-3.5 h-3.5" /> Nấu ngay
                            </button>

                            <div className="w-8 h-8 rounded-xl bg-white/5 flex items-center justify-center text-zinc-400 group-hover:text-white group-hover:bg-white/10 transition-colors">
                              <ChevronRight className="w-4 h-4" />
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

          </div>

          {/* Interactive Cooking Modal */}
          <CookingModeModal
            recipe={selectedCookingRecipe}
            isOpen={isCookingModalOpen}
            onClose={() => setIsCookingModalOpen(false)}
          />
        </div>
      </AnimatedPage>
    </ReactLenis>
  );
}
