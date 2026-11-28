import { useState, useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router";
import api from "../../service/api";
import { Search, Loader2, ArrowRight, Flame, Clock, ChefHat, X } from "lucide-react";
import { motion } from "framer-motion";
import { ReactLenis } from "lenis/react";
import { AnimatedPage } from "../components/AnimatedPage";
import { ImageWithFallback } from "../components/imgFallBack/ImageWithFallback";
import { CookingModeModal } from "../components/CookingModeModal";

export function SearchRecipe() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const query = searchParams.get("q") || "";

  const [searchInput, setSearchInput] = useState(query);
  const [isLoading, setIsLoading] = useState(false);
  const [recipe, setRecipe] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  // Cooking Mode Modal
  const [isCookingModalOpen, setIsCookingModalOpen] = useState(false);

  useEffect(() => {
    if (query) {
      setSearchInput(query);
      fetchRecipe(query);
    }
  }, [query]);

  const fetchRecipe = async (searchStr: string) => {
    setIsLoading(true);
    setError(null);
    setRecipe(null);

    try {
      const res = await api.post("/recipe/search", {
        query: searchStr,
      });

      const suggestions = res.data.suggestions;
      if (suggestions && suggestions.length > 0) {
        const rawRecipe = suggestions[0];
        const p = rawRecipe.nutrition?.protein || 0;
        const c = rawRecipe.nutrition?.carbs || 0;
        const f = rawRecipe.nutrition?.fat || 0;
        const cal = Math.round(p * 4 + c * 4 + f * 9);

        setRecipe({
          id: `search-${Date.now()}`,
          name: rawRecipe.name,
          reason: rawRecipe.reason,
          cookingTime: rawRecipe.cookingTime || 30,
          cookTime: rawRecipe.cookingTime || 30,
          calories: cal || 350,
          protein: p,
          carbs: c,
          fat: f,
          image: rawRecipe.image || "https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=800",
          ingredientsList: rawRecipe.ingredients || [],
          ingredients: rawRecipe.ingredients || [],
          instructions: rawRecipe.instructions || [],
          available_ingredients: rawRecipe.ingredients || [],
          missing_ingredients: [],
          servings: 2,
        });
      } else {
        setError("Không tìm thấy kết quả phù hợp cho món ăn này.");
      }
    } catch (err) {
      setError("Hệ thống đang quá tải hoặc từ khóa chưa rõ. Vui lòng thử lại.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchInput.trim()) {
      setSearchParams({ q: searchInput.trim() });
    }
  };

  const handleViewRecipeDetail = async (recipeData: any) => {
    const token = localStorage.getItem("access_token");
    if (token) {
      try {
        await api.post(
          '/save-history',
          {
            input_data: { query: query },
            detected_ingredients: recipeData.ingredientsList || [],
            selected_recipe: recipeData,
          },
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );
      } catch (err) {
        console.error("Lỗi lưu lịch sử tìm kiếm:", err);
      }
    }
    navigate(`/recipe/${recipeData.id}`, { state: { recipe: recipeData } });
  };

  return (
    <ReactLenis root>
      <AnimatedPage>
        <div className="min-h-screen bg-[#000000] p-6 md:p-10 flex flex-col items-center justify-center text-white font-sans selection:bg-white selection:text-black relative">
          <div className="absolute inset-0 bg-dot-pattern opacity-20 pointer-events-none" />

          <div className="w-full max-w-4xl relative z-10 pt-16 pb-24">
            
            {/* Search Input Bar */}
            <form onSubmit={handleSearchSubmit} className="mb-10 max-w-xl mx-auto">
              <div className="relative">
                <Search className="w-5 h-5 text-emerald-400 absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Tìm món bất kỳ (VD: Bò lúc lắc, Canh chua, Bún chả...)"
                  className="w-full bg-[#0A0A0C] border border-white/10 rounded-2xl pl-12 pr-28 py-3.5 text-sm text-white placeholder-zinc-500 focus:border-emerald-400 outline-none transition-colors shadow-xl"
                />
                <button
                  type="submit"
                  className="absolute right-2 top-2 bottom-2 px-4 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-black font-bold text-xs uppercase tracking-wider transition-colors"
                >
                  Tìm
                </button>
              </div>
            </form>

            <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="mb-12 text-center">
              <span className="text-xs font-bold uppercase tracking-widest text-emerald-400 mb-1 block">
                Intelligent Recipe Query
              </span>
              <h1 className="text-3xl md:text-5xl font-bold tracking-tight">
                {query ? `"${query}"` : "Tìm kiếm công thức nấu ăn"}
              </h1>
            </motion.div>

            {isLoading && (
              <div className="flex flex-col items-center py-20">
                <Loader2 className="w-8 h-8 text-emerald-400 animate-spin mb-4" />
                <p className="text-zinc-500 text-xs font-semibold animate-pulse uppercase tracking-widest">
                  AI đang tra cứu dữ liệu ẩm thực & dinh dưỡng...
                </p>
              </div>
            )}

            {error && !isLoading && (
              <div className="py-16 text-center bg-[#0A0A0A] border border-white/5 rounded-3xl max-w-lg mx-auto">
                <Search className="w-10 h-10 text-zinc-700 mx-auto mb-4" />
                <p className="text-zinc-400 font-medium text-sm mb-6">{error}</p>
                <button
                  onClick={() => navigate("/")}
                  className="text-xs font-semibold text-emerald-400 border-b border-emerald-400/40 hover:border-emerald-400 transition-all pb-1"
                >
                  Quay lại trang chủ
                </button>
              </div>
            )}

            {!isLoading && recipe && (
              <motion.div
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-[#0A0A0C] rounded-[2.5rem] p-6 md:p-8 border border-white/10 flex flex-col md:flex-row gap-8 items-center shadow-2xl"
              >
                <div className="w-full md:w-1/2 h-[380px] rounded-2xl overflow-hidden shrink-0 relative">
                  <ImageWithFallback
                    src={recipe.image}
                    alt={recipe.name}
                    className="w-full h-full object-cover filter brightness-95"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent opacity-80" />
                </div>

                <div className="w-full md:w-1/2 pr-2 md:pr-4 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-2 mb-3">
                      <span className="px-3 py-1 bg-emerald-500/10 border border-emerald-500/30 rounded-full text-[10px] font-bold text-emerald-300 uppercase tracking-widest">
                        AI Selected Dish
                      </span>
                    </div>
                    <h2 className="text-2xl md:text-3xl font-bold mb-3 tracking-tight text-white">
                      {recipe.name}
                    </h2>
                    <p className="text-zinc-400 text-xs leading-relaxed mb-6 italic">
                      "{recipe.reason}"
                    </p>

                    <div className="flex gap-8 mb-8 border-t border-white/5 pt-6">
                      <div>
                        <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest mb-1 flex items-center gap-1">
                          <Flame className="w-3.5 h-3.5 text-orange-400" /> Năng lượng
                        </p>
                        <p className="text-2xl font-bold">
                          {recipe.calories}
                          <span className="text-xs font-normal text-zinc-500 ml-1">kcal</span>
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest mb-1 flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-emerald-400" /> Chuẩn bị
                        </p>
                        <p className="text-2xl font-bold">
                          {recipe.cookingTime}
                          <span className="text-xs font-normal text-zinc-500 ml-1">phút</span>
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-3">
                    <button
                      onClick={() => setIsCookingModalOpen(true)}
                      className="flex-1 py-3.5 rounded-full bg-emerald-400 hover:bg-emerald-300 text-black font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all shadow-lg shadow-emerald-500/20"
                    >
                      <ChefHat className="w-4 h-4" /> Vào bếp nấu ngay
                    </button>
                    <button
                      onClick={() => handleViewRecipeDetail(recipe)}
                      className="px-6 py-3.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 text-white font-semibold text-xs transition-colors flex items-center justify-center gap-2"
                    >
                      Chi tiết <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </motion.div>
            )}

          </div>

          {/* Cooking Mode Modal */}
          <CookingModeModal
            recipe={recipe}
            isOpen={isCookingModalOpen}
            onClose={() => setIsCookingModalOpen(false)}
          />
        </div>
      </AnimatedPage>
    </ReactLenis>
  );
}
