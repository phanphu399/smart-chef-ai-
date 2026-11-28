import { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router";
import {
  Clock,
  Flame,
  Users,
  ArrowLeft,
  Activity,
  ChefHat,
  Heart,
  Share2,
  Check,
  CheckCircle2,
  ShoppingCart,
  Sparkles,
  Info
} from "lucide-react";
import { motion, useScroll, useTransform, AnimatePresence } from "framer-motion";
import { ReactLenis } from "lenis/react";
import { AnimatedPage } from "../components/AnimatedPage";
import { ImageWithFallback } from "../components/imgFallBack/ImageWithFallback";
import { CookingModeModal } from "../components/CookingModeModal";
import { isFavorite, toggleFavorite } from "../utils/favorites";

export function RecipeDetailPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const recipe = location.state?.recipe;

  const [isCookingModalOpen, setIsCookingModalOpen] = useState(false);
  const [isFav, setIsFav] = useState(false);
  const [copiedToast, setCopiedToast] = useState(false);
  const [checkedIngredients, setCheckedIngredients] = useState<Record<number, boolean>>({});

  const { scrollYProgress } = useScroll();
  const yImage = useTransform(scrollYProgress, [0, 1], ["0%", "35%"]);
  const opacityImage = useTransform(scrollYProgress, [0, 0.7], [1, 0.2]);

  useEffect(() => {
    if (recipe?.name) {
      setIsFav(isFavorite(recipe.name));
    }
  }, [recipe]);

  if (!recipe) {
    return (
      <AnimatedPage>
        <div className="min-h-screen flex items-center justify-center bg-[#0B0E14] p-6">
          <div className="bg-[#121620] border border-white/[0.08] rounded-3xl p-10 text-center max-w-md shadow-2xl">
            <Activity className="w-12 h-12 text-zinc-500 mx-auto mb-4" />
            <h2 className="text-xl font-bold text-white mb-2 font-display">Không tìm thấy công thức</h2>
            <p className="text-zinc-400 text-sm mb-6">
              Công thức này có thể đã bị xóa hoặc không được truyền đúng tham số.
            </p>
            <button
              onClick={() => navigate("/")}
              className="px-6 py-3 bg-amber-500 text-black font-bold rounded-full text-xs hover:bg-amber-400 transition-colors shadow-lg shadow-amber-500/20"
            >
              Quay lại Quét & Gợi ý
            </button>
          </div>
        </div>
      </AnimatedPage>
    );
  }

  const safeArray = (data: any): string[] => {
    if (Array.isArray(data)) return data;
    if (typeof data === "string") {
      return data.includes("\n")
        ? data.split("\n").map((s) => s.trim()).filter(Boolean)
        : [data.trim()];
    }
    if (data) return [String(data)];
    return [];
  };

  const ingredientsToDisplay = safeArray(recipe.ingredientsList || recipe.ingredients);
  const instructionsToDisplay = safeArray(recipe.instructions);
  const availableIngredients = safeArray(recipe.available_ingredients);
  const missingIngredients = safeArray(recipe.missing_ingredients);

  const handleToggleFav = () => {
    const nextState = toggleFavorite(recipe);
    setIsFav(nextState);
  };

  const handleCopyRecipe = () => {
    const text = [
      `🍳 Công thức: ${recipe.name}`,
      `⏱️ Thời gian: ${recipe.cookTime || recipe.cookingTime || 20} phút | 🔥 ${recipe.calories || 250} kcal | 👥 ${recipe.servings || 2} phần`,
      ``,
      `🛒 Nguyên liệu:`,
      ...ingredientsToDisplay.map((i: string) => `- ${i}`),
      ``,
      `📝 Hướng dẫn thực hiện:`,
      ...instructionsToDisplay.map((step: string, idx: number) => `${idx + 1}. ${step}`),
      ``,
      `— Gợi ý bởi SmartChefAI (YOLOv8 Computer Vision)`
    ].join("\n");

    navigator.clipboard.writeText(text);
    setCopiedToast(true);
    setTimeout(() => setCopiedToast(false), 2500);
  };

  const toggleCheckIngredient = (index: number) => {
    setCheckedIngredients((prev) => ({
      ...prev,
      [index]: !prev[index],
    }));
  };

  return (
    <ReactLenis root>
      <AnimatedPage>
        <div className="min-h-screen relative bg-[#0B0E14] text-[#F1F5F9] font-sans pb-36">
          
          {/* Toast Notification */}
          <AnimatePresence>
            {copiedToast && (
              <motion.div
                initial={{ opacity: 0, y: -20, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -20, scale: 0.9 }}
                className="fixed top-8 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-full bg-amber-500 text-black font-bold text-xs shadow-2xl flex items-center gap-2"
              >
                <Check className="w-4 h-4" /> Đã sao chép công thức vào bộ nhớ tạm!
              </motion.div>
            )}
          </AnimatePresence>

          {/* Hero Parallax Background */}
          <div className="fixed inset-0 h-[65vh] z-0 overflow-hidden bg-black pointer-events-none">
            <motion.div style={{ y: yImage, opacity: opacityImage }} className="w-full h-full">
              <ImageWithFallback
                src={recipe.image}
                alt={recipe.name}
                className="w-full h-full object-cover filter brightness-[0.55] contrast-110"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0B0E14] via-[#0B0E14]/65 to-transparent" />
            </motion.div>
          </div>

          <div className="relative z-10 max-w-5xl mx-auto px-6 pt-8">
            
            {/* Top Navigation */}
            <div className="flex items-center justify-between mb-16">
              <motion.button
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                onClick={() => navigate(-1)}
                className="inline-flex items-center gap-2 px-4 py-2 bg-[#0E121A]/80 hover:bg-white/10 backdrop-blur-md border border-white/10 rounded-full text-xs font-semibold transition-all hover:scale-105 text-zinc-200"
              >
                <ArrowLeft className="w-4 h-4" /> Trở về
              </motion.button>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleCopyRecipe}
                  className="px-4 py-2 bg-[#0E121A]/80 hover:bg-white/10 backdrop-blur-md border border-white/10 rounded-full text-xs font-semibold text-zinc-300 hover:text-white transition-all flex items-center gap-1.5 hover:scale-105"
                  title="Sao chép công thức"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Sao chép</span>
                </button>

                <button
                  onClick={handleToggleFav}
                  className={`px-4 py-2 backdrop-blur-md border rounded-full text-xs font-semibold transition-all flex items-center gap-1.5 hover:scale-105 ${
                    isFav
                      ? "bg-rose-500/20 border-rose-500/40 text-rose-400"
                      : "bg-[#0E121A]/80 hover:bg-white/10 border-white/10 text-zinc-300 hover:text-white"
                  }`}
                  title={isFav ? "Bỏ yêu thích" : "Lưu vào yêu thích"}
                >
                  <Heart className={`w-3.5 h-3.5 ${isFav ? "fill-rose-500 text-rose-500" : ""}`} />
                  <span>{isFav ? "Đã lưu" : "Yêu thích"}</span>
                </button>
              </div>
            </div>

            {/* Header Content */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="mb-12"
            >
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs font-semibold mb-4">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Gợi ý chuẩn vị theo nguyên liệu</span>
              </div>

              <h1 className="text-4xl md:text-6xl font-black tracking-tight leading-tight mb-6 max-w-4xl font-display text-white">
                {recipe.name}
              </h1>

              {recipe.reason && (
                <p className="text-zinc-300 text-sm md:text-base mb-8 max-w-2xl leading-relaxed italic border-l-2 border-amber-400 pl-4 py-0.5">
                  "{recipe.reason}"
                </p>
              )}

              {/* Meta Pills & Cooking Trigger */}
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-2 bg-[#121620]/90 backdrop-blur-md px-4 py-2.5 rounded-2xl border border-white/[0.08]">
                  <Flame className="w-4 h-4 text-orange-400" />
                  <span className="font-bold text-xs">{recipe.calories || 250} kcal</span>
                </div>
                <div className="flex items-center gap-2 bg-[#121620]/90 backdrop-blur-md px-4 py-2.5 rounded-2xl border border-white/[0.08]">
                  <Clock className="w-4 h-4 text-amber-400" />
                  <span className="font-bold text-xs">{recipe.cookTime || recipe.cookingTime || 20} phút</span>
                </div>
                <div className="flex items-center gap-2 bg-[#121620]/90 backdrop-blur-md px-4 py-2.5 rounded-2xl border border-white/[0.08]">
                  <Users className="w-4 h-4 text-sky-400" />
                  <span className="font-bold text-xs">{recipe.servings || 2} phần ăn</span>
                </div>

                <button
                  onClick={() => setIsCookingModalOpen(true)}
                  className="flex items-center gap-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black px-6 py-2.5 rounded-2xl font-bold text-xs transition-all shadow-lg shadow-amber-500/20 hover:scale-105 active:scale-95"
                >
                  <ChefHat className="w-4 h-4" /> Vào bếp nấu (Cooking Mode)
                </button>
              </div>
            </motion.div>

            {/* Main Content Grid */}
            <div className="grid md:grid-cols-12 gap-8">
              
              {/* CỘT TRÁI: NGUYÊN LIỆU & DINH DƯỠNG */}
              <div className="md:col-span-5 space-y-6">
                
                {/* Available vs Missing Breakdown */}
                {(availableIngredients.length > 0 || missingIngredients.length > 0) && (
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    className="bg-[#121620] rounded-3xl p-6 border border-white/[0.08] shadow-xl"
                  >
                    <h2 className="text-xs font-bold text-zinc-400 uppercase tracking-widest mb-4 flex items-center justify-between">
                      <span>Đối chiếu nguyên liệu</span>
                      <span className="text-[10px] text-amber-400 font-mono font-bold">
                        {availableIngredients.length}/{availableIngredients.length + missingIngredients.length} có sẵn
                      </span>
                    </h2>

                    {availableIngredients.length > 0 && (
                      <div className="mb-4">
                        <span className="text-[11px] font-semibold text-emerald-400 flex items-center gap-1.5 mb-2">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Đã nhận diện sẵn ({availableIngredients.length}):
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {availableIngredients.map((ing, idx) => (
                            <span
                              key={idx}
                              className="px-2.5 py-1 bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 rounded-xl text-xs font-medium"
                            >
                              {ing}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {missingIngredients.length > 0 && (
                      <div>
                        <span className="text-[11px] font-semibold text-amber-400 flex items-center gap-1.5 mb-2">
                          <ShoppingCart className="w-3.5 h-3.5" /> Cần chuẩn bị thêm / Gia vị ({missingIngredients.length}):
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {missingIngredients.map((ing, idx) => (
                            <span
                              key={idx}
                              className="px-2.5 py-1 bg-amber-500/10 border border-amber-500/30 text-amber-300 rounded-xl text-xs font-medium"
                            >
                              {ing}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </motion.div>
                )}

                {/* Detailed Ingredient Checklist */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  className="bg-[#121620] rounded-3xl p-6 border border-white/[0.08] shadow-xl"
                >
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-xs font-bold text-zinc-400 uppercase tracking-widest">
                      Tất cả nguyên liệu ({ingredientsToDisplay.length})
                    </h2>
                    <span className="text-[10px] text-zinc-500">Tick chọn khi sơ chế</span>
                  </div>

                  <ul className="space-y-2.5">
                    {ingredientsToDisplay.map((ingredient: string, index: number) => {
                      const isChecked = !!checkedIngredients[index];
                      return (
                        <li
                          key={index}
                          onClick={() => toggleCheckIngredient(index)}
                          className={`flex items-center gap-3 p-2.5 rounded-2xl cursor-pointer transition-all border ${
                            isChecked
                              ? "bg-white/[0.02] border-white/5 text-zinc-500 line-through"
                              : "bg-[#161B28] border-white/5 text-zinc-200 hover:border-amber-500/30"
                          }`}
                        >
                          <div
                            className={`w-5 h-5 rounded-lg border flex items-center justify-center shrink-0 transition-colors ${
                              isChecked
                                ? "bg-amber-400 border-amber-400 text-black font-bold"
                                : "border-white/20 bg-black/40 text-transparent"
                            }`}
                          >
                            <Check className="w-3.5 h-3.5" />
                          </div>
                          <span className="text-xs leading-relaxed select-none">{ingredient}</span>
                        </li>
                      );
                    })}
                  </ul>
                </motion.div>

                {/* Nutrition Panel */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  className="bg-[#121620] rounded-3xl p-6 border border-white/[0.08] shadow-xl"
                >
                  <h2 className="text-xs font-bold text-zinc-400 uppercase tracking-widest mb-4">
                    Giá trị dinh dưỡng (Macros)
                  </h2>
                  <div className="grid grid-cols-3 gap-3 text-center">
                    <div className="bg-[#161B28] rounded-2xl p-3 border border-white/5">
                      <span className="text-[10px] text-zinc-400 uppercase tracking-wider block mb-1">Protein</span>
                      <span className="text-lg font-black text-emerald-400">
                        {recipe.protein || recipe.nutrition?.protein || 15}
                        <span className="text-xs font-normal text-zinc-500 ml-0.5">g</span>
                      </span>
                    </div>

                    <div className="bg-[#161B28] rounded-2xl p-3 border border-white/5">
                      <span className="text-[10px] text-zinc-400 uppercase tracking-wider block mb-1">Carbs</span>
                      <span className="text-lg font-black text-amber-400">
                        {recipe.carbs || recipe.nutrition?.carbs || 25}
                        <span className="text-xs font-normal text-zinc-500 ml-0.5">g</span>
                      </span>
                    </div>

                    <div className="bg-[#161B28] rounded-2xl p-3 border border-white/5">
                      <span className="text-[10px] text-zinc-400 uppercase tracking-wider block mb-1">Chất béo</span>
                      <span className="text-lg font-black text-rose-400">
                        {recipe.fat || recipe.nutrition?.fat || 8}
                        <span className="text-xs font-normal text-zinc-500 ml-0.5">g</span>
                      </span>
                    </div>
                  </div>
                </motion.div>
              </div>

              {/* CỘT PHẢI: HƯỚNG DẪN THỰC HIỆN & AI CHEF */}
              <div className="md:col-span-7 space-y-6">
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  className="bg-[#121620] rounded-3xl p-6 md:p-8 border border-white/[0.08] shadow-xl"
                >
                  <div className="flex items-center justify-between mb-6 pb-4 border-b border-white/10">
                    <div>
                      <h2 className="text-lg font-bold text-white font-display">Hướng dẫn thực hiện từng bước</h2>
                      <p className="text-xs text-zinc-400 mt-0.5">
                        Làm theo các bước để đạt hương vị chuẩn và giữ trọn dưỡng chất.
                      </p>
                    </div>

                    <button
                      onClick={() => setIsCookingModalOpen(true)}
                      className="px-3.5 py-1.5 rounded-full bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-400 text-xs font-bold transition-all flex items-center gap-1.5 shrink-0"
                    >
                      <ChefHat className="w-3.5 h-3.5" /> Bật chế độ nấu
                    </button>
                  </div>

                  <div className="space-y-4">
                    {instructionsToDisplay.map((instruction: string, index: number) => (
                      <div
                        key={index}
                        className="flex gap-4 p-4 rounded-2xl bg-[#161B28] border border-white/5 hover:border-amber-500/20 transition-colors"
                      >
                        <div className="shrink-0 w-8 h-8 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs font-black flex items-center justify-center">
                          {String(index + 1).padStart(2, "0")}
                        </div>
                        <p className="text-zinc-200 text-xs md:text-sm leading-relaxed mt-1">
                          {instruction}
                        </p>
                      </div>
                    ))}
                  </div>

                  {/* Chef Pro Tip Callout */}
                  <div className="mt-8 p-4 rounded-2xl bg-amber-500/5 border border-amber-500/20 flex items-start gap-3">
                    <Info className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <div className="text-xs leading-relaxed text-zinc-300">
                      <strong className="text-amber-400 font-semibold block mb-0.5">
                        Mẹo nhỏ từ Bếp Trưởng:
                      </strong>
                      Nếu muốn đổi vị hoặc điều chỉnh lượng gia vị khi nấu món này, bạn có thể bấm vào <strong>"Vào bếp nấu"</strong> và dùng tab <strong>"Hỏi Bếp Trưởng AI"</strong> để hỏi kỹ thuật nêm nếm hoặc nguyên liệu thay thế nhé!
                    </div>
                  </div>
                </motion.div>
              </div>

            </div>
          </div>

          {/* Interactive Cooking Modal */}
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
