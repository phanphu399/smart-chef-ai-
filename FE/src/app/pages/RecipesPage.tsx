import { useState } from "react";
import api from "../../service/api";
import { useNavigate } from "react-router";
import {
  Search,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flame,
  ArrowRight,
  Plus,
  X,
  Loader2,
  Sparkles,
  Settings2,
  ChefHat,
  CheckCircle2,
  Users
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { ReactLenis } from "lenis/react";
import { ImageWithFallback } from "../components/imgFallBack/ImageWithFallback";
import { AnimatedPage, staggerContainer, fadeInUp } from "../components/AnimatedPage";
import { CookingModeModal } from "../components/CookingModeModal";

const ITEMS_PER_PAGE = 6;
const DIET_OPTIONS = ["Gym", "Giảm cân", "Bệnh", "Ăn lành mạnh", "Ăn chay"];
const QUICK_INGREDIENTS = [
  "Thịt bò", "Thịt heo", "Thịt gà", "Trứng gà", "Cà chua",
  "Hành tây", "Đậu hũ", "Tôm tươi", "Nấm rơm", "Cà rốt", "Khoai tây", "Hành lá"
];

export function RecipesPage() {
  const navigate = useNavigate();

  const [ingredients, setIngredients] = useState<string[]>([]);
  const [ingredientInput, setIngredientInput] = useState("");
  const [dietModes, setDietModes] = useState<string[]>([]);
  const [allergens, setAllergens] = useState<string[]>([]);
  const [allergenInput, setAllergenInput] = useState("");

  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedRecipes, setGeneratedRecipes] = useState<any[]>([]);
  const [hasSearched, setHasSearched] = useState(false);

  // Cooking Mode Modal
  const [selectedCookingRecipe, setSelectedCookingRecipe] = useState<any | null>(null);
  const [isCookingModalOpen, setIsCookingModalOpen] = useState(false);

  const [currentPage, setCurrentPage] = useState(1);
  const totalPages = Math.ceil(generatedRecipes.length / ITEMS_PER_PAGE) || 1;
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const currentRecipes = generatedRecipes.slice(startIndex, startIndex + ITEMS_PER_PAGE);

  const handleAddIngredient = (e?: React.KeyboardEvent) => {
    if (e && e.key !== 'Enter') return;
    const val = ingredientInput.trim();
    if (val && !ingredients.includes(val)) setIngredients([...ingredients, val]);
    setIngredientInput("");
  };

  const handleToggleQuickIngredient = (item: string) => {
    if (ingredients.includes(item)) {
      setIngredients(ingredients.filter((i) => i !== item));
    } else {
      setIngredients([...ingredients, item]);
    }
  };

  const handleAddAllergen = (e?: React.KeyboardEvent) => {
    if (e && e.key !== 'Enter') return;
    const val = allergenInput.trim();
    if (val && !allergens.includes(val)) setAllergens([...allergens, val]);
    setAllergenInput("");
  };

  const toggleDietMode = (mode: string) => {
    setDietModes((prev) =>
      prev.includes(mode) ? prev.filter((m) => m !== mode) : [...prev, mode]
    );
  };

  const handleGenerate = async () => {
    if (ingredients.length === 0) return alert("Vui lòng nhập ít nhất 1 nguyên liệu.");
    setIsGenerating(true);
    setHasSearched(true);
    try {
      const res = await api.post("/recipe/generate", { ingredients, dietModes, allergens });
      const mappedRecipes = (res.data.suggestions || []).map((recipe: any, index: number) => {
        const p = recipe.nutrition?.protein || 0;
        const c = recipe.nutrition?.carbs || 0;
        const f = recipe.nutrition?.fat || 0;
        return {
          id: `ai-gen-${Date.now()}-${index}`,
          name: recipe.name,
          reason: recipe.reason,
          cookingTime: recipe.cookingTime || 15,
          cookTime: recipe.cookingTime || 15,
          calories: Math.round(p * 4 + c * 4 + f * 9) || recipe.calories || 250,
          protein: p,
          carbs: c,
          fat: f,
          image: recipe.image || "https://images.unsplash.com/photo-1495521821757-a1efb6729352?w=500",
          ingredientsList: recipe.ingredients || [],
          available_ingredients: recipe.available_ingredients || [],
          missing_ingredients: recipe.missing_ingredients || [],
          instructions: recipe.instructions || [],
          servings: recipe.servings || 2,
        };
      });
      setGeneratedRecipes(mappedRecipes);
      setCurrentPage(1);
    } catch (err) {
      alert("Có lỗi khi tạo công thức.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleOpenCooking = (recipe: any, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setSelectedCookingRecipe(recipe);
    setIsCookingModalOpen(true);
  };

  // LƯU LỊCH SỬ TRƯỚC KHI CHUYỂN TRANG
  const handleViewRecipeDetail = async (recipe: any) => {
    const token = localStorage.getItem("access_token");
    if (token) {
      try {
        await api.post(
          '/save-history',
          {
            input_data: { dietModes, allergens },
            detected_ingredients: ingredients,
            selected_recipe: recipe,
          },
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );
      } catch (err) {
        console.error("Lỗi lưu lịch sử:", err);
      }
    }
    navigate(`/recipe/${recipe.id}`, { state: { recipe } });
  };

  return (
    <ReactLenis root>
      <AnimatedPage>
        <div className="min-h-screen bg-[#000000] text-white selection:bg-white selection:text-black font-sans pb-32">
          <div className="fixed inset-0 bg-dot-pattern opacity-30 pointer-events-none" />

          <section className="relative z-10 max-w-6xl mx-auto pt-20 px-6">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-12">
              <span className="text-xs font-bold uppercase tracking-widest text-emerald-400 mb-1 block">
                Recipe Creator Engine
              </span>
              <h1 className="text-4xl md:text-6xl font-bold tracking-tight mb-4">
                Sáng tạo <span className="text-zinc-500">công thức.</span>
              </h1>
              <p className="text-zinc-400 text-base md:text-lg max-w-2xl">
                Cung cấp danh sách nguyên liệu bạn đang có hoặc chọn nhanh từ gợi ý. Hệ thống AI sẽ phân tích và kết hợp món ăn thơm ngon, chuẩn dinh dưỡng.
              </p>
            </motion.div>

            {/* Input Studio Card */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="bg-white/[0.02] backdrop-blur-xl border border-white/10 rounded-[2rem] p-8 md:p-10 mb-16 shadow-2xl"
            >
              <div className="grid md:grid-cols-2 gap-12">
                {/* Cột trái: Nguyên liệu */}
                <div>
                  <label className="text-sm font-semibold text-white mb-4 flex items-center gap-2">
                    <Search className="w-4 h-4 text-emerald-400" /> Nhập nguyên liệu sẵn có
                  </label>
                  
                  <div className="relative mb-4">
                    <input
                      type="text"
                      value={ingredientInput}
                      onChange={(e) => setIngredientInput(e.target.value)}
                      onKeyDown={handleAddIngredient}
                      placeholder="VD: Thịt bò, cà chua, hành tây..."
                      className="w-full bg-white/5 border border-white/10 rounded-2xl px-5 py-4 text-white focus:border-emerald-400 outline-none transition-all placeholder:text-zinc-600 text-sm"
                    />
                    <button
                      onClick={() => handleAddIngredient()}
                      className="absolute right-2 top-2 bottom-2 aspect-square bg-white text-black rounded-xl flex items-center justify-center hover:bg-zinc-200 transition-colors"
                    >
                      <Plus className="w-5 h-5" />
                    </button>
                  </div>

                  {/* Quick Suggestions Chips */}
                  <div className="mb-6">
                    <span className="text-[11px] font-semibold text-zinc-500 uppercase tracking-wider block mb-2">
                      Gợi ý thêm nhanh:
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {QUICK_INGREDIENTS.map((item) => {
                        const active = ingredients.includes(item);
                        return (
                          <button
                            key={item}
                            type="button"
                            onClick={() => handleToggleQuickIngredient(item)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all border ${
                              active
                                ? "bg-emerald-500/20 border-emerald-500/40 text-emerald-300"
                                : "bg-white/5 border-white/5 text-zinc-400 hover:border-white/20 hover:text-white"
                            }`}
                          >
                            {active ? `✓ ${item}` : `+ ${item}`}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Active Ingredients List */}
                  <div>
                    <span className="text-[11px] font-semibold text-zinc-500 uppercase tracking-wider block mb-2">
                      Nguyên liệu đã chọn ({ingredients.length}):
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {ingredients.map((ing) => (
                        <span
                          key={ing}
                          className="px-3.5 py-1.5 bg-emerald-500/10 border border-emerald-500/30 rounded-full text-xs font-semibold text-emerald-300 flex items-center gap-2 group"
                        >
                          {ing}
                          <X
                            className="w-3.5 h-3.5 text-zinc-400 cursor-pointer group-hover:text-white transition-colors"
                            onClick={() => setIngredients(ingredients.filter((i) => i !== ing))}
                          />
                        </span>
                      ))}
                      {ingredients.length === 0 && (
                        <span className="text-xs text-zinc-500 italic">
                          Chưa có nguyên liệu nào được chọn.
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Cột phải: Settings & Kiêng kỵ */}
                <div className="space-y-8 md:border-l md:border-white/10 md:pl-12">
                  <div>
                    <label className="text-sm font-semibold text-white mb-4 flex items-center gap-2">
                      <Settings2 className="w-4 h-4 text-emerald-400" /> Chế độ ăn ưu tiên
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {DIET_OPTIONS.map((opt) => (
                        <button
                          key={opt}
                          onClick={() => toggleDietMode(opt)}
                          className={`px-4 py-2 text-xs rounded-full transition-all border ${
                            dietModes.includes(opt)
                              ? "bg-white text-black border-white font-bold shadow-md"
                              : "bg-transparent text-zinc-400 border-white/10 hover:border-white/30 hover:text-white"
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="text-sm font-semibold text-white mb-3 block">
                      Kiêng kỵ / Dị ứng thực phẩm
                    </label>
                    <div className="relative mb-3">
                      <input
                        type="text"
                        value={allergenInput}
                        onChange={(e) => setAllergenInput(e.target.value)}
                        onKeyDown={handleAddAllergen}
                        placeholder="VD: Đậu phộng, tôm, sữa bò..."
                        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white focus:border-white/30 outline-none transition-colors"
                      />
                      <button
                        onClick={() => handleAddAllergen()}
                        className="absolute right-1.5 top-1.5 bottom-1.5 px-3 bg-white/10 hover:bg-white/20 rounded-lg text-xs font-semibold text-white transition-colors"
                      >
                        Thêm
                      </button>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {allergens.map((al) => (
                        <span
                          key={al}
                          className="px-3 py-1 bg-red-500/10 border border-red-500/20 text-red-400 rounded-full text-xs font-medium flex items-center gap-1.5"
                        >
                          {al}
                          <X
                            className="w-3 h-3 cursor-pointer hover:text-red-300"
                            onClick={() => setAllergens(allergens.filter((a) => a !== al))}
                          />
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Button */}
              <div className="mt-10 pt-8 border-t border-white/10 flex justify-end">
                <button
                  onClick={handleGenerate}
                  disabled={isGenerating || ingredients.length === 0}
                  className="w-full md:w-auto px-10 py-4 bg-emerald-400 hover:bg-emerald-300 text-black font-bold text-sm rounded-full hover:scale-105 active:scale-95 transition-transform disabled:opacity-50 disabled:hover:scale-100 flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20"
                >
                  {isGenerating ? <Loader2 className="w-5 h-5 animate-spin" /> : <Sparkles className="w-5 h-5" />}
                  {isGenerating ? "Đang lên thực đơn AI..." : "Phân tích & Đề xuất món"}
                </button>
              </div>
            </motion.div>

            {/* Kết Quả */}
            {hasSearched && !isGenerating && (
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
                <div className="flex items-center justify-between mb-8">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-widest text-emerald-400 mb-1 block">
                      Generated Menu
                    </span>
                    <h2 className="text-2xl md:text-3xl font-bold text-white">Kết quả đề xuất cho bạn</h2>
                  </div>
                </div>

                {currentRecipes.length > 0 ? (
                  <>
                    <motion.div
                      variants={staggerContainer}
                      initial="initial"
                      animate="animate"
                      className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12"
                    >
                      {currentRecipes.map((recipe, index) => (
                        <motion.div
                          key={recipe.id}
                          variants={fadeInUp}
                          custom={index}
                          className="bg-[#0A0A0C] border border-white/10 hover:border-emerald-500/40 rounded-3xl overflow-hidden group transition-all flex flex-col justify-between"
                        >
                          <div>
                            {/* Card Image */}
                            <div className="relative h-56 overflow-hidden">
                              <ImageWithFallback
                                src={recipe.image}
                                alt={recipe.name}
                                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                              />
                              <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0C] via-transparent to-transparent" />
                              <div className="absolute top-4 right-4 flex items-center gap-2">
                                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-black/70 backdrop-blur-md border border-white/10 text-white flex items-center gap-1">
                                  <Clock className="w-3.5 h-3.5 text-emerald-400" /> {recipe.cookingTime}p
                                </span>
                              </div>
                            </div>

                            {/* Card Content */}
                            <div className="p-6">
                              <h3 className="text-xl font-bold text-white mb-2 leading-tight group-hover:text-emerald-400 transition-colors">
                                {recipe.name}
                              </h3>
                              <p className="text-xs text-zinc-400 mb-4 line-clamp-2 leading-relaxed">
                                {recipe.reason}
                              </p>

                              {/* Available vs Missing Tags */}
                              <div className="space-y-2 mb-4 pt-3 border-t border-white/5 text-xs">
                                {recipe.available_ingredients && recipe.available_ingredients.length > 0 && (
                                  <div className="flex items-start gap-1.5 text-emerald-400">
                                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                                    <div className="leading-tight">
                                      <span className="font-bold">Đã có: </span>
                                      <span className="text-zinc-300">
                                        {recipe.available_ingredients.slice(0, 3).join(", ")}
                                        {recipe.available_ingredients.length > 3 && ` +${recipe.available_ingredients.length - 3}`}
                                      </span>
                                    </div>
                                  </div>
                                )}

                                {recipe.missing_ingredients && recipe.missing_ingredients.length > 0 && (
                                  <div className="flex items-start gap-1.5 text-amber-400">
                                    <Sparkles className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                                    <div className="leading-tight">
                                      <span className="font-bold">Cần thêm: </span>
                                      <span className="text-zinc-400">
                                        {recipe.missing_ingredients.slice(0, 3).join(", ")}
                                        {recipe.missing_ingredients.length > 3 && ` +${recipe.missing_ingredients.length - 3}`}
                                      </span>
                                    </div>
                                  </div>
                                )}
                              </div>

                              <div className="flex items-center gap-3 text-xs text-zinc-500">
                                <span className="flex items-center gap-1">
                                  <Flame className="w-3.5 h-3.5 text-orange-400" /> {recipe.calories} kcal
                                </span>
                                <span>•</span>
                                <span className="flex items-center gap-1">
                                  <Users className="w-3.5 h-3.5 text-sky-400" /> {recipe.servings} phần
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Card Actions */}
                          <div className="p-6 pt-0 flex gap-2">
                            <button
                              onClick={(e) => handleOpenCooking(recipe, e)}
                              className="flex-1 py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all shadow-md shadow-emerald-500/10"
                            >
                              <ChefHat className="w-4 h-4" /> Vào bếp nấu
                            </button>
                            <button
                              onClick={() => handleViewRecipeDetail(recipe)}
                              className="px-4 py-3 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 text-white font-semibold text-xs transition-colors"
                              title="Xem chi tiết món"
                            >
                              Chi tiết
                            </button>
                          </div>
                        </motion.div>
                      ))}
                    </motion.div>

                    {totalPages > 1 && (
                      <div className="flex justify-center items-center gap-2">
                        <button
                          onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
                          disabled={currentPage === 1}
                          className="w-10 h-10 border border-white/10 rounded-full flex justify-center items-center disabled:opacity-30 hover:bg-white/5 text-white transition-colors"
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>
                        {Array.from({ length: totalPages }).map((_, idx) => (
                          <button
                            key={idx + 1}
                            onClick={() => setCurrentPage(idx + 1)}
                            className={`w-10 h-10 text-sm font-medium rounded-full transition-colors ${
                              currentPage === idx + 1
                                ? "bg-white text-black font-bold"
                                : "text-zinc-400 hover:text-white hover:bg-white/5"
                            }`}
                          >
                            {idx + 1}
                          </button>
                        ))}
                        <button
                          onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
                          disabled={currentPage === totalPages}
                          className="w-10 h-10 border border-white/10 rounded-full flex justify-center items-center disabled:opacity-30 hover:bg-white/5 text-white transition-colors"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="p-12 border border-white/10 rounded-3xl text-center bg-white/[0.02]">
                    <p className="text-zinc-400 font-medium">Không tìm thấy công thức phù hợp với dữ liệu đầu vào.</p>
                    <p className="text-zinc-600 text-xs mt-1">Hãy thử thêm nguyên liệu phổ biến khác!</p>
                  </div>
                )}
              </motion.div>
            )}
          </section>

          {/* Cooking Mode Modal */}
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
