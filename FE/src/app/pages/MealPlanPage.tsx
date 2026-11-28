import { useState, useEffect } from "react";
import api from "../../service/api";
import {
  Calendar,
  Flame,
  Coffee,
  Sun,
  Moon,
  Loader2,
  Sparkles,
  AlertCircle,
  RefreshCw,
  ShoppingCart,
  Check,
  Copy,
  X,
  ChefHat,
  ArrowRight
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { ReactLenis } from "lenis/react";
import { AnimatedPage, staggerContainer, fadeInUp } from "../components/AnimatedPage";
import { CookingModeModal } from "../components/CookingModeModal";

interface MealInfo {
  name: string;
  calories: number;
}

interface DayPlan {
  day: string;
  daily_total_calories: number;
  meals: {
    breakfast: MealInfo;
    lunch: MealInfo;
    dinner: MealInfo;
  };
}

export function MealPlanPage() {
  const [weeklyPlan, setWeeklyPlan] = useState<DayPlan[] | null>(null);
  const [isFetching, setIsFetching] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Grocery List Modal
  const [isGroceryOpen, setIsGroceryOpen] = useState(false);
  const [groceryItems, setGroceryItems] = useState<{ id: string; name: string; category: string; checked: boolean }[]>([]);
  const [copied, setCopied] = useState(false);

  // Meal Detail / Cooking Modal
  const [selectedMeal, setSelectedMeal] = useState<{ name: string; calories: number; day: string; type: string } | null>(null);
  const [isFetchingMealRecipe, setIsFetchingMealRecipe] = useState(false);
  const [activeCookingRecipe, setActiveCookingRecipe] = useState<any | null>(null);
  const [isCookingModalOpen, setIsCookingModalOpen] = useState(false);

  useEffect(() => {
    fetchSavedPlan();
  }, []);

  const fetchSavedPlan = async () => {
    const token = localStorage.getItem("access_token");
    if (!token) return setError("Vui lòng đăng nhập để xem lộ trình.");
    setIsFetching(true);
    try {
      const res = await api.get("/recipe/weekly-plan");
      if (res.data.weekly_plan) {
        setWeeklyPlan(res.data.weekly_plan);
        generateGroceryList(res.data.weekly_plan);
      }
    } catch (err) {
      setError("Không thể tải lộ trình.");
    } finally {
      setIsFetching(false);
    }
  };

  const generateNewPlan = async () => {
    const token = localStorage.getItem("access_token");
    setIsGenerating(true);
    setError(null);
    try {
      const res = await api.post("/recipe/weekly-plan", {});
      if (res.data.weekly_plan) {
        setWeeklyPlan(res.data.weekly_plan);
        generateGroceryList(res.data.weekly_plan);
      }
    } catch (err) {
      setError("Lỗi khi tạo lộ trình mới.");
    } finally {
      setIsGenerating(false);
    }
  };

  // Tự động phân tích và tạo danh sách đi chợ cả tuần từ các món ăn
  const generateGroceryList = (plan: DayPlan[]) => {
    const mealNames: string[] = [];
    plan.forEach((d) => {
      if (d.meals?.breakfast?.name) mealNames.push(d.meals.breakfast.name);
      if (d.meals?.lunch?.name) mealNames.push(d.meals.lunch.name);
      if (d.meals?.dinner?.name) mealNames.push(d.meals.dinner.name);
    });

    // Map các nguyên liệu tiêu biểu từ tên món ăn Việt Nam
    const categories: Record<string, string[]> = {
      "Thực phẩm tươi sống & Đạm": [],
      "Rau củ quả tươi": [],
      "Gia vị & Đồ khô": ["Nước mắm", "Dầu ăn", "Hạt nêm", "Tiêu xay", "Đường", "Tỏi, hành khô"],
    };

    mealNames.forEach((name) => {
      const lower = name.toLowerCase();
      if (lower.includes("bò")) categories["Thực phẩm tươi sống & Đạm"].push("Thịt bò");
      if (lower.includes("gà")) categories["Thực phẩm tươi sống & Đạm"].push("Thịt gà");
      if (lower.includes("heo") || lower.includes("sườn")) categories["Thực phẩm tươi sống & Đạm"].push("Thịt heo / Sườn");
      if (lower.includes("tôm")) categories["Thực phẩm tươi sống & Đạm"].push("Tôm tươi");
      if (lower.includes("cá")) categories["Thực phẩm tươi sống & Đạm"].push("Cá tươi");
      if (lower.includes("trứng")) categories["Thực phẩm tươi sống & Đạm"].push("Trứng gà");
      if (lower.includes("đậu") || lower.includes("tofu")) categories["Thực phẩm tươi sống & Đạm"].push("Đậu hũ non");

      if (lower.includes("cà chua")) categories["Rau củ quả tươi"].push("Cà chua");
      if (lower.includes("cải") || lower.includes("xào")) categories["Rau củ quả tươi"].push("Rau cải / Rau xanh");
      if (lower.includes("bí") || lower.includes("canh")) categories["Rau củ quả tươi"].push("Bí đao / Bí đỏ");
      if (lower.includes("nấm")) categories["Rau củ quả tươi"].push("Nấm tươi");
      if (lower.includes("chuối")) categories["Rau củ quả tươi"].push("Chuối");
      if (lower.includes("khoai")) categories["Rau củ quả tươi"].push("Khoai tây / Khoai lang");
    });

    const items: { id: string; name: string; category: string; checked: boolean }[] = [];
    let idCounter = 1;
    for (const [cat, rawList] of Object.entries(categories)) {
      const unique = Array.from(new Set(rawList));
      unique.forEach((item) => {
        items.push({
          id: `item-${idCounter++}`,
          name: item,
          category: cat,
          checked: false,
        });
      });
    }

    setGroceryItems(items);
  };

  const toggleGroceryItem = (id: string) => {
    setGroceryItems((prev) =>
      prev.map((i) => (i.id === id ? { ...i, checked: !i.checked } : i))
    );
  };

  const copyGroceryList = () => {
    const lines = ["🛒 DANH SÁCH ĐI CHỢ TUẦN NÀY (SmartChefAI):"];
    const grouped: Record<string, string[]> = {};
    groceryItems.forEach((i) => {
      if (!grouped[i.category]) grouped[i.category] = [];
      grouped[i.category].push(`${i.checked ? " [x] " : " [ ] "} ${i.name}`);
    });
    for (const [cat, list] of Object.entries(grouped)) {
      lines.push(`\n* ${cat}:`);
      list.forEach((item) => lines.push(`  ${item}`));
    }
    navigator.clipboard.writeText(lines.join("\n"));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Tra cứu công thức chi tiết cho món trong lộ trình và mở Cooking Mode
  const handleCookMeal = async (mealName: string, calories: number) => {
    setIsFetchingMealRecipe(true);
    try {
      const res = await api.post("/recipe/search", { query: mealName });
      const found = res.data.suggestions?.[0];
      if (found) {
        setActiveCookingRecipe({
          name: found.name,
          cookTime: found.cookingTime || 20,
          calories: found.calories || calories,
          servings: 2,
          ingredients: found.ingredients || [],
          instructions: found.instructions || [],
          available_ingredients: found.ingredients || [],
          missing_ingredients: [],
        });
        setIsCookingModalOpen(true);
      }
    } catch (err) {
      console.error("Lỗi tìm công thức:", err);
    } finally {
      setIsFetchingMealRecipe(false);
      setSelectedMeal(null);
    }
  };

  const completedGroceryCount = groceryItems.filter((i) => i.checked).length;

  return (
    <ReactLenis root>
      <AnimatedPage>
        <div className="relative min-h-screen bg-[#000000] text-white p-6 md:p-10 font-sans pb-32">
          <div className="absolute inset-0 bg-dot-pattern opacity-30 pointer-events-none" />

          <div className="max-w-7xl mx-auto relative z-10 pt-10">
            {/* Header */}
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-14 flex flex-col md:flex-row md:justify-between md:items-end gap-6"
            >
              <div>
                <span className="text-xs font-bold uppercase tracking-widest text-emerald-400 mb-1 block">
                  7-Day Nutrition Schedule
                </span>
                <h1 className="text-4xl md:text-5xl font-bold tracking-tight mb-2">
                  Lộ trình <span className="text-zinc-500">dinh dưỡng của bạn.</span>
                </h1>
                <p className="text-zinc-400 text-sm max-w-xl">
                  Thực đơn 7 ngày được cá nhân hóa hoàn toàn theo mục tiêu sức khỏe và danh sách kiêng kỵ của bạn. Nhấn vào bất kỳ món ăn nào để xem công thức và bắt đầu nấu!
                </p>
              </div>

              {weeklyPlan && (
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    onClick={() => setIsGroceryOpen(true)}
                    className="px-6 py-3 rounded-full bg-emerald-400 hover:bg-emerald-300 text-black font-bold text-xs uppercase tracking-wider transition-all flex items-center gap-2 shadow-lg shadow-emerald-500/20"
                  >
                    <ShoppingCart className="w-4 h-4" /> Danh sách đi chợ ({completedGroceryCount}/{groceryItems.length})
                  </button>

                  <button
                    onClick={generateNewPlan}
                    disabled={isGenerating}
                    className="px-5 py-3 rounded-full bg-white/10 hover:bg-white/20 text-white font-medium text-xs transition-all flex items-center gap-2 disabled:opacity-50"
                  >
                    {isGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
                    {isGenerating ? "Đang xử lý..." : "Đổi lộ trình mới"}
                  </button>
                </div>
              )}
            </motion.div>

            <AnimatePresence mode="wait">
              {isFetching ? (
                <motion.div
                  key="fetching"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex flex-col items-center py-32 text-zinc-500"
                >
                  <Loader2 className="w-8 h-8 animate-spin mb-4 text-emerald-400" />
                  <p className="text-sm font-medium">Đang tải dữ liệu thực đơn...</p>
                </motion.div>
              ) : isGenerating ? (
                <motion.div
                  key="generating"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex flex-col items-center py-32 text-center"
                >
                  <Sparkles className="w-12 h-12 text-emerald-400 mb-6 animate-pulse" />
                  <h3 className="text-2xl font-bold text-white mb-2">Đang thiết kế lộ trình 7 ngày</h3>
                  <p className="text-zinc-400 text-sm">AI đang cân đối calo từng bữa ăn cho bạn...</p>
                </motion.div>
              ) : error ? (
                <motion.div
                  key="error"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="bg-red-500/5 p-10 rounded-3xl border border-red-500/10 max-w-xl mx-auto mt-20 text-center"
                >
                  <AlertCircle className="w-10 h-10 text-red-500 mx-auto mb-4" />
                  <p className="text-red-400 font-medium mb-6">{error}</p>
                  <button
                    onClick={fetchSavedPlan}
                    className="px-6 py-2.5 bg-red-500 text-white rounded-full text-sm font-medium hover:bg-red-600 transition-colors"
                  >
                    Thử lại
                  </button>
                </motion.div>
              ) : !weeklyPlan ? (
                <motion.div
                  key="empty"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="text-center py-24 bg-white/[0.02] rounded-[2rem] border border-white/10 max-w-3xl mx-auto"
                >
                  <Calendar className="w-12 h-12 text-zinc-600 mx-auto mb-6" />
                  <h2 className="text-2xl font-bold text-white mb-4">Chưa có lộ trình ăn uống</h2>
                  <p className="text-zinc-500 text-sm mb-8 px-8">
                    Hệ thống sẽ dựa vào hồ sơ dinh dưỡng và chế độ ăn của bạn để lập thực đơn 7 ngày hoàn chỉnh.
                  </p>
                  <button
                    onClick={generateNewPlan}
                    className="px-8 py-3.5 bg-emerald-400 hover:bg-emerald-300 text-black rounded-full font-bold text-sm hover:scale-105 transition-transform flex items-center gap-2 mx-auto shadow-lg shadow-emerald-500/20"
                  >
                    <Sparkles className="w-4 h-4" /> Bắt đầu tạo lộ trình AI
                  </button>
                </motion.div>
              ) : (
                <motion.div
                  key="content"
                  variants={staggerContainer}
                  initial="initial"
                  animate="animate"
                  className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
                >
                  {weeklyPlan.map((dayPlan, index) => (
                    <motion.div
                      key={index}
                      variants={fadeInUp}
                      className="bg-[#0A0A0C] rounded-3xl p-6 border border-white/10 hover:border-emerald-500/30 transition-all flex flex-col justify-between"
                    >
                      <div>
                        {/* Day Header */}
                        <div className="flex justify-between items-center mb-6 pb-4 border-b border-white/10">
                          <h2 className="text-xl font-bold text-white">{dayPlan.day}</h2>
                          <span className="text-xs font-semibold text-emerald-400 flex items-center gap-1 bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/20">
                            <Flame className="w-3.5 h-3.5 text-orange-400" /> {dayPlan.daily_total_calories} kcal
                          </span>
                        </div>

                        {/* Meals List */}
                        <div className="space-y-4">
                          {[
                            { meal: dayPlan.meals.breakfast, icon: Coffee, title: "Bữa sáng" },
                            { meal: dayPlan.meals.lunch, icon: Sun, title: "Bữa trưa" },
                            { meal: dayPlan.meals.dinner, icon: Moon, title: "Bữa tối" },
                          ].map((data, i) => (
                            <div
                              key={i}
                              onClick={() =>
                                setSelectedMeal({
                                  name: data.meal.name,
                                  calories: data.meal.calories,
                                  day: dayPlan.day,
                                  type: data.title,
                                })
                              }
                              className="p-3.5 rounded-2xl bg-white/[0.02] border border-white/5 hover:border-emerald-500/30 hover:bg-white/[0.05] transition-all cursor-pointer group"
                            >
                              <div className="flex items-center justify-between text-xs font-semibold text-zinc-500 mb-1 uppercase tracking-wide">
                                <span className="flex items-center gap-1.5 group-hover:text-emerald-400 transition-colors">
                                  <data.icon className="w-3.5 h-3.5" /> {data.title}
                                </span>
                                <span className="text-zinc-400 text-[11px]">{data.meal.calories} kcal</span>
                              </div>
                              <p className="text-white font-medium text-sm leading-snug group-hover:text-emerald-300 transition-colors flex items-center justify-between">
                                <span>{data.meal.name}</span>
                                <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity text-emerald-400 shrink-0 ml-1" />
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Grocery List Modal */}
          <AnimatePresence>
            {isGroceryOpen && (
              <>
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setIsGroceryOpen(false)}
                  className="fixed inset-0 bg-black/80 backdrop-blur-sm z-40"
                />
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95, y: 20 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: 20 }}
                    className="bg-[#0c0c0e] border border-white/10 rounded-3xl w-full max-w-2xl max-h-[85vh] overflow-hidden flex flex-col shadow-2xl text-white"
                  >
                    {/* Modal Header */}
                    <div className="p-6 border-b border-white/10 flex items-center justify-between bg-black/40">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                          <ShoppingCart className="w-5 h-5" />
                        </div>
                        <div>
                          <h3 className="text-lg font-bold text-white">Danh sách đi chợ tuần này</h3>
                          <p className="text-xs text-zinc-400">
                            Đã mua {completedGroceryCount}/{groceryItems.length} món • Tự động tổng hợp từ lộ trình 7 ngày
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={copyGroceryList}
                          className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/10 text-xs font-semibold text-white flex items-center gap-1.5 transition-colors"
                          title="Sao chép danh sách vào bộ nhớ tạm"
                        >
                          {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                          <span>{copied ? "Đã sao chép!" : "Copy checklist"}</span>
                        </button>
                        <button
                          onClick={() => setIsGroceryOpen(false)}
                          className="w-9 h-9 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-center text-zinc-400 hover:text-white transition-colors"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Modal Body */}
                    <div className="p-6 overflow-y-auto space-y-6 flex-1">
                      {["Thực phẩm tươi sống & Đạm", "Rau củ quả tươi", "Gia vị & Đồ khô"].map((cat) => {
                        const catItems = groceryItems.filter((i) => i.category === cat);
                        if (catItems.length === 0) return null;
                        return (
                          <div key={cat} className="space-y-2">
                            <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                              {cat}
                            </h4>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              {catItems.map((item) => (
                                <div
                                  key={item.id}
                                  onClick={() => toggleGroceryItem(item.id)}
                                  className={`p-3 rounded-xl border flex items-center gap-3 cursor-pointer select-none transition-all ${
                                    item.checked
                                      ? "bg-white/[0.02] border-white/5 opacity-50 line-through"
                                      : "bg-white/5 border-white/10 hover:border-emerald-500/40 hover:bg-white/10"
                                  }`}
                                >
                                  <div
                                    className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                                      item.checked
                                        ? "bg-emerald-500 border-emerald-500 text-black"
                                        : "border-white/20"
                                    }`}
                                  >
                                    {item.checked && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                                  </div>
                                  <span className="text-xs font-medium text-zinc-200">{item.name}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </motion.div>
                </div>
              </>
            )}
          </AnimatePresence>

          {/* Quick Meal Action Modal */}
          <AnimatePresence>
            {selectedMeal && (
              <>
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setSelectedMeal(null)}
                  className="fixed inset-0 bg-black/80 backdrop-blur-sm z-40"
                />
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className="bg-[#0c0c0e] border border-white/10 rounded-3xl w-full max-w-md p-6 shadow-2xl text-white"
                  >
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                          {selectedMeal.day} • {selectedMeal.type}
                        </span>
                        <h3 className="text-xl font-bold text-white mt-1">{selectedMeal.name}</h3>
                        <p className="text-xs text-zinc-400 mt-1 flex items-center gap-1">
                          <Flame className="w-3.5 h-3.5 text-orange-400" /> {selectedMeal.calories} kcal
                        </p>
                      </div>
                      <button
                        onClick={() => setSelectedMeal(null)}
                        className="text-zinc-500 hover:text-white"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>

                    <p className="text-xs text-zinc-400 mb-6 leading-relaxed">
                      Bạn muốn xem công thức chi tiết và mở đồng hồ đếm ngược để nấu món này ngay không?
                    </p>

                    <div className="flex gap-2">
                      <button
                        onClick={() => setSelectedMeal(null)}
                        className="flex-1 py-3 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-semibold text-zinc-400 hover:text-white transition-colors"
                      >
                        Đóng
                      </button>
                      <button
                        onClick={() => handleCookMeal(selectedMeal.name, selectedMeal.calories)}
                        disabled={isFetchingMealRecipe}
                        className="flex-1 py-3 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-black font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all shadow-lg shadow-emerald-500/20"
                      >
                        {isFetchingMealRecipe ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <ChefHat className="w-4 h-4" />
                        )}
                        <span>{isFetchingMealRecipe ? "Đang tải..." : "Vào bếp nấu"}</span>
                      </button>
                    </div>
                  </motion.div>
                </div>
              </>
            )}
          </AnimatePresence>

          {/* Cooking Mode Modal */}
          <CookingModeModal
            recipe={activeCookingRecipe}
            isOpen={isCookingModalOpen}
            onClose={() => setIsCookingModalOpen(false)}
          />
        </div>
      </AnimatedPage>
    </ReactLenis>
  );
}
