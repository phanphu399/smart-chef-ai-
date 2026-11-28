import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import api from "../../service/api";
import {
  Clock,
  X,
  ChevronLeft,
  ChevronRight,
  Search,
  Activity,
  Trash2,
  ChefHat,
  Flame,
  Users,
  CheckCircle2,
  AlertTriangle,
  Heart,
  ExternalLink
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { ReactLenis } from "lenis/react";
import { AnimatedPage } from "../components/AnimatedPage";
import { ImageWithFallback } from "../components/imgFallBack/ImageWithFallback";
import { CookingModeModal } from "../components/CookingModeModal";
import { getFavorites, toggleFavorite } from "../utils/favorites";

interface HistoryItem {
  id: string;
  image: string;
  detectedItems: number;
  timestamp: string;
  topIngredients: string[];
  recipe?: {
    name: string;
    calories: number;
    servings: number;
    cookingTime?: number;
    cookTime?: number;
    ingredients: string[];
    instructions: string[];
    available_ingredients?: string[];
    missing_ingredients?: string[];
  };
}

export function HistoryPage() {
  const navigate = useNavigate();
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedItem, setSelectedItem] = useState<HistoryItem | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  // Cooking Mode Modal
  const [selectedCookingRecipe, setSelectedCookingRecipe] = useState<any | null>(null);
  const [isCookingModalOpen, setIsCookingModalOpen] = useState(false);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;
  const [favoritesSet, setFavoritesSet] = useState<Set<string>>(new Set());

  useEffect(() => {
    fetchHistory();
    const favs = getFavorites();
    setFavoritesSet(new Set(favs.map((f) => f.name.toLowerCase())));
  }, []);

  const handleToggleFavorite = (recipe: any, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (!recipe) return;
    toggleFavorite(recipe);
    const favs = getFavorites();
    setFavoritesSet(new Set(favs.map((f) => f.name.toLowerCase())));
  };

  const fetchHistory = async () => {
    const token = localStorage.getItem("access_token");
    if (!token) return navigate("/auth");
    try {
      const res = await api.get("/my-history");
      const formattedHistory: HistoryItem[] = (res.data.history || []).map((item: any) => {
        const firstRecipe = item.suggestions?.[0];
        const dateObj = new Date(item.timestamp);
        return {
          id: item._id,
          image: firstRecipe?.image || "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400",
          detectedItems: item.detected_ingredients?.length || 0,
          timestamp: `${dateObj.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })} · ${dateObj.toLocaleDateString('vi-VN')}`,
          topIngredients: item.detected_ingredients || [],
          recipe: firstRecipe
            ? {
                name: firstRecipe.name,
                calories:
                  Math.round(
                    (firstRecipe.nutrition?.protein || 0) * 4 +
                      (firstRecipe.nutrition?.carbs || 0) * 4 +
                      (firstRecipe.nutrition?.fat || 0) * 9
                  ) || firstRecipe.calories || 250,
                cookingTime: firstRecipe.cookingTime || firstRecipe.cookTime || 20,
                cookTime: firstRecipe.cookingTime || firstRecipe.cookTime || 20,
                servings: firstRecipe.servings || 2,
                ingredients: firstRecipe.ingredientsList || firstRecipe.ingredients || [],
                instructions: firstRecipe.instructions || [],
                available_ingredients: firstRecipe.available_ingredients || [],
                missing_ingredients: firstRecipe.missing_ingredients || [],
              }
            : undefined,
        };
      });
      setHistory(formattedHistory);
    } catch (err) {
      console.error("Lỗi lấy lịch sử:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteItem = async (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    try {
      await api.delete(`/history/${id}`);
      setHistory((prev) => prev.filter((item) => item.id !== id));
      if (selectedItem?.id === id) setSelectedItem(null);
    } catch (err) {
      console.error("Lỗi xóa bản ghi:", err);
    }
  };

  const handleClearAll = async () => {
    if (!window.confirm("Bạn có chắc chắn muốn xóa toàn bộ lịch sử phân tích không?")) return;
    try {
      await api.delete("/history");
      setHistory([]);
      setSelectedItem(null);
    } catch (err) {
      console.error("Lỗi dọn dẹp lịch sử:", err);
    }
  };

  const handleOpenCooking = (recipe: any, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setSelectedCookingRecipe(recipe);
    setIsCookingModalOpen(true);
  };

  const filteredHistory = history.filter((item) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    const recipeName = item.recipe?.name?.toLowerCase() || "";
    const ingredients = item.topIngredients.join(" ").toLowerCase();
    return recipeName.includes(q) || ingredients.includes(q);
  });

  const totalPages = Math.ceil(filteredHistory.length / itemsPerPage) || 1;
  const currentItems = filteredHistory.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  return (
    <ReactLenis root>
      <AnimatedPage>
        <div className="relative min-h-screen bg-[#0B0E14] text-[#F1F5F9] p-6 md:p-10 pb-36 font-sans">
          <div className="max-w-6xl mx-auto pt-8">
            
            {/* Header */}
            <div className="mb-10 flex flex-col md:flex-row justify-between items-start md:items-end border-b border-white/[0.08] pb-8 gap-6">
              <div>
                <span className="text-xs font-bold uppercase tracking-widest text-amber-400 mb-1.5 block">
                  Activity Logs
                </span>
                <h1 className="text-3xl md:text-4xl font-black tracking-tight mb-2 text-white font-display">
                  Lịch sử nấu ăn & phân tích
                </h1>
                <p className="text-zinc-400 text-sm">
                  Xem lại thực đơn đã gợi ý, kiểm tra danh sách nguyên liệu và bắt đầu nấu lại bất cứ lúc nào.
                </p>
              </div>

              <div className="flex items-center gap-3 w-full md:w-auto justify-between md:justify-end">
                <div className="text-xs font-semibold text-zinc-300 bg-[#121620] px-4 py-2.5 rounded-full border border-white/[0.08]">
                  Tổng: <strong className="text-amber-400">{history.length}</strong> lần quét
                </div>

                {history.length > 0 && (
                  <button
                    onClick={handleClearAll}
                    className="text-xs font-semibold text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 px-4 py-2.5 rounded-full border border-rose-500/20 transition-colors flex items-center gap-1.5"
                    title="Xóa toàn bộ lịch sử"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Xóa tất cả
                  </button>
                )}
              </div>
            </div>

            {/* Search Filter */}
            {history.length > 0 && (
              <div className="mb-8 max-w-md">
                <div className="relative">
                  <Search className="w-4 h-4 text-zinc-500 absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setCurrentPage(1);
                    }}
                    placeholder="Tìm theo tên món hoặc nguyên liệu..."
                    className="w-full bg-[#121620] border border-white/[0.08] rounded-2xl pl-11 pr-4 py-3 text-xs text-white placeholder-zinc-500 focus:border-amber-400 outline-none transition-colors"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery("")}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* List or Loading State */}
            {isLoading ? (
              <div className="py-24 flex flex-col items-center">
                <Activity className="w-8 h-8 text-amber-400 animate-spin mb-3" />
                <p className="text-xs text-zinc-500 font-medium">Đang tải lịch sử hoạt động...</p>
              </div>
            ) : filteredHistory.length > 0 ? (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                  {currentItems.map((item) => (
                    <motion.div
                      key={item.id}
                      whileHover={{ y: -4 }}
                      onClick={() => setSelectedItem(item)}
                      className="bg-[#121620] border border-white/[0.08] hover:border-amber-500/40 rounded-3xl overflow-hidden cursor-pointer group flex flex-col relative shadow-xl transition-all"
                    >
                      <div className="relative h-48">
                        <ImageWithFallback
                          src={item.image}
                          alt="Scan"
                          className="w-full h-full object-cover filter grayscale-[15%] group-hover:grayscale-0 transition-all duration-500 group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#121620] via-transparent to-transparent opacity-90" />
                        
                        <div className="absolute top-3 left-3 bg-[#0B0E14]/80 backdrop-blur-md px-3 py-1.5 rounded-full border border-white/10 text-[11px] font-medium text-white flex items-center gap-1.5">
                          <Clock className="w-3 h-3 text-amber-400" /> {item.timestamp.split(' · ')[0]}
                        </div>

                        {/* Quick Favorite & Delete Buttons */}
                        <div className="absolute top-3 right-3 flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-all">
                          {item.recipe && (
                            <button
                              onClick={(e) => handleToggleFavorite(item.recipe, e)}
                              className={`w-8 h-8 rounded-full backdrop-blur-md border flex items-center justify-center transition-all ${
                                favoritesSet.has(item.recipe.name?.toLowerCase())
                                  ? "bg-rose-500/25 border-rose-500/50 text-rose-400"
                                  : "bg-black/60 hover:bg-white/20 border-white/10 text-zinc-300 hover:text-white"
                              }`}
                              title={favoritesSet.has(item.recipe.name?.toLowerCase()) ? "Bỏ yêu thích" : "Yêu thích"}
                            >
                              <Heart className={`w-3.5 h-3.5 ${favoritesSet.has(item.recipe.name?.toLowerCase()) ? "fill-rose-500 text-rose-500" : ""}`} />
                            </button>
                          )}
                          <button
                            onClick={(e) => handleDeleteItem(item.id, e)}
                            className="w-8 h-8 rounded-full bg-black/60 hover:bg-rose-500/80 backdrop-blur-md border border-white/10 text-zinc-400 hover:text-white flex items-center justify-center transition-all"
                            title="Xóa mục này"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="p-5 flex-1 flex flex-col justify-between">
                        <div>
                          <h3 className="font-bold text-white mb-2 line-clamp-1 group-hover:text-amber-400 transition-colors font-display">
                            {item.recipe?.name || "Chưa xác định"}
                          </h3>

                          <div className="flex flex-wrap gap-1 mb-4">
                            {item.topIngredients.slice(0, 3).map((ing, idx) => (
                              <span
                                key={idx}
                                className="px-2 py-0.5 bg-white/5 text-zinc-300 rounded-lg text-[10px] font-medium border border-white/5"
                              >
                                {ing}
                              </span>
                            ))}
                            {item.topIngredients.length > 3 && (
                              <span className="px-1.5 py-0.5 text-zinc-500 text-[10px]">
                                +{item.topIngredients.length - 3}
                              </span>
                            )}
                          </div>
                        </div>

                        {item.recipe && (
                          <div className="pt-3 border-t border-white/5 flex items-center justify-between text-xs">
                            <span className="text-zinc-400 flex items-center gap-1">
                              <Flame className="w-3.5 h-3.5 text-orange-400" /> {item.recipe.calories} kcal
                            </span>
                            <button
                              onClick={(e) => handleOpenCooking(item.recipe, e)}
                              className="px-3 py-1 rounded-xl bg-amber-500/10 hover:bg-amber-400 hover:text-black border border-amber-500/30 text-amber-400 font-bold text-[11px] flex items-center gap-1 transition-all"
                            >
                              <ChefHat className="w-3 h-3" /> Nấu lại
                            </button>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  ))}
                </div>

                {totalPages > 1 && (
                  <div className="flex justify-center items-center gap-2 mt-12">
                    <button
                      onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
                      disabled={currentPage === 1}
                      className="w-10 h-10 border border-white/10 rounded-full flex items-center justify-center hover:bg-white/5 transition-colors disabled:opacity-30"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <span className="text-sm font-medium text-zinc-400 mx-4">
                      {currentPage} / {totalPages}
                    </span>
                    <button
                      onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
                      disabled={currentPage === totalPages}
                      className="w-10 h-10 border border-white/10 rounded-full flex items-center justify-center hover:bg-white/5 transition-colors disabled:opacity-30"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </>
            ) : (
              <div className="text-center py-20 border border-white/[0.08] rounded-3xl bg-[#121620]">
                <Search className="w-8 h-8 text-zinc-600 mx-auto mb-4" />
                <p className="text-zinc-300 font-medium">Chưa có dữ liệu lịch sử phù hợp.</p>
                <p className="text-zinc-500 text-xs mt-1">Hãy thử quét thêm nguyên liệu từ trang chủ!</p>
              </div>
            )}
          </div>

          {/* Cooking Mode Modal */}
          <CookingModeModal
            recipe={selectedCookingRecipe}
            isOpen={isCookingModalOpen}
            onClose={() => setIsCookingModalOpen(false)}
          />

          {/* Detail Modal */}
          <AnimatePresence>
            {selectedItem && selectedItem.recipe && (
              <>
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setSelectedItem(null)}
                  className="fixed inset-0 bg-black/85 backdrop-blur-md z-40"
                />
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 md:p-8 pointer-events-none">
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95, y: 20 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: 20 }}
                    onClick={(e) => e.stopPropagation()}
                    className="bg-[#121620] border border-white/[0.08] rounded-3xl max-w-4xl w-full max-h-[90vh] overflow-y-auto pointer-events-auto shadow-2xl flex flex-col"
                  >
                    {/* Sticky Modal Header */}
                    <div className="sticky top-0 bg-[#121620]/95 backdrop-blur-xl border-b border-white/[0.08] px-8 py-5 flex items-center justify-between z-10">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold uppercase tracking-wider text-amber-400">
                            Chi tiết món ăn đã lưu
                          </span>
                          <span className="text-xs text-zinc-500">•</span>
                          <span className="text-xs text-zinc-400">{selectedItem.timestamp}</span>
                        </div>
                        <h2 className="text-2xl font-bold text-white mt-1 font-display">{selectedItem.recipe.name}</h2>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => {
                            const recipe = selectedItem.recipe;
                            setSelectedItem(null);
                            navigate(`/recipe/${selectedItem.id}`, { state: { recipe } });
                          }}
                          className="px-3.5 py-1.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-300 hover:text-white text-xs font-semibold flex items-center gap-1.5 transition-colors"
                          title="Xem trang công thức chi tiết"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">Chi tiết</span>
                        </button>

                        <button
                          onClick={() => handleToggleFavorite(selectedItem.recipe)}
                          className={`w-9 h-9 flex items-center justify-center rounded-full border transition-colors ${
                            favoritesSet.has(selectedItem.recipe.name?.toLowerCase())
                              ? "bg-rose-500/20 border-rose-500/40 text-rose-400"
                              : "bg-white/5 hover:bg-white/10 border-white/10 text-zinc-400 hover:text-white"
                          }`}
                          title={favoritesSet.has(selectedItem.recipe.name?.toLowerCase()) ? "Bỏ yêu thích" : "Lưu vào yêu thích"}
                        >
                          <Heart
                            className={`w-4 h-4 ${
                              favoritesSet.has(selectedItem.recipe.name?.toLowerCase())
                                ? "fill-rose-500 text-rose-500"
                                : ""
                            }`}
                          />
                        </button>

                        <button
                          onClick={() => handleDeleteItem(selectedItem.id)}
                          className="w-9 h-9 flex items-center justify-center rounded-full bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 transition-colors border border-rose-500/20"
                          title="Xóa mục lịch sử này"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setSelectedItem(null)}
                          className="w-9 h-9 flex items-center justify-center rounded-full bg-white/5 hover:bg-white/10 transition-colors text-zinc-400 hover:text-white"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Modal Body */}
                    <div className="p-8 space-y-8 flex-1">
                      <div className="grid md:grid-cols-12 gap-8">
                        <div className="md:col-span-5 h-64 rounded-2xl overflow-hidden border border-white/10 shrink-0 relative">
                          <img
                            src={selectedItem.image}
                            alt={selectedItem.recipe.name}
                            className="w-full h-full object-cover"
                          />
                        </div>

                        <div className="md:col-span-7 flex flex-col justify-between">
                          <div className="grid grid-cols-3 gap-3 p-4 bg-white/5 rounded-2xl border border-white/5 text-center">
                            <div>
                              <p className="text-[10px] text-zinc-400 uppercase tracking-widest font-semibold mb-1">
                                Năng lượng
                              </p>
                              <p className="text-xl font-bold text-white flex items-center justify-center gap-1">
                                <Flame className="w-4 h-4 text-orange-400" /> {selectedItem.recipe.calories}
                              </p>
                            </div>
                            <div>
                              <p className="text-[10px] text-zinc-400 uppercase tracking-widest font-semibold mb-1">
                                Thời gian
                              </p>
                              <p className="text-xl font-bold text-white flex items-center justify-center gap-1">
                                <Clock className="w-4 h-4 text-amber-400" /> {selectedItem.recipe.cookingTime}p
                              </p>
                            </div>
                            <div>
                              <p className="text-[10px] text-zinc-400 uppercase tracking-widest font-semibold mb-1">
                                Khẩu phần
                              </p>
                              <p className="text-xl font-bold text-white flex items-center justify-center gap-1">
                                <Users className="w-4 h-4 text-sky-400" /> {selectedItem.recipe.servings}
                              </p>
                            </div>
                          </div>

                          <div className="mt-6">
                            <p className="text-xs text-zinc-400 mb-2 uppercase tracking-widest font-semibold">
                              Nguyên liệu chính
                            </p>
                            <div className="flex flex-wrap gap-1.5">
                              {selectedItem.recipe.ingredients.map((ing, i) => (
                                <span
                                  key={i}
                                  className="px-3 py-1 bg-white/5 border border-white/5 rounded-full text-xs text-zinc-300"
                                >
                                  {ing}
                                </span>
                              ))}
                            </div>
                          </div>

                          <div className="mt-6">
                            <button
                              onClick={() => handleOpenCooking(selectedItem.recipe)}
                              className="w-full py-3.5 rounded-full bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black font-bold text-sm uppercase tracking-wider flex items-center justify-center gap-2 transition-all shadow-lg shadow-amber-500/20"
                            >
                              <ChefHat className="w-4 h-4" /> Bắt đầu nấu lại món này
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Instructions */}
                      {selectedItem.recipe.instructions && selectedItem.recipe.instructions.length > 0 && (
                        <div className="pt-6 border-t border-white/10">
                          <h4 className="text-sm font-bold uppercase tracking-widest text-zinc-400 mb-4">
                            Các bước hướng dẫn
                          </h4>
                          <div className="space-y-3">
                            {selectedItem.recipe.instructions.map((step, idx) => (
                              <div
                                key={idx}
                                className="p-4 rounded-xl bg-[#161B28] border border-white/5 flex items-start gap-3"
                              >
                                <span className="w-6 h-6 rounded-full bg-amber-500/20 border border-amber-500/30 text-amber-400 text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                                  {idx + 1}
                                </span>
                                <p className="text-sm text-zinc-200 leading-relaxed">{step}</p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </motion.div>
                </div>
              </>
            )}
          </AnimatePresence>
        </div>
      </AnimatedPage>
    </ReactLenis>
  );
}
