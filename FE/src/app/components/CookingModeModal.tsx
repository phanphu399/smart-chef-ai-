import React, { useState, useEffect, useRef } from "react";
import { X, Play, Pause, RotateCcw, CheckCircle2, Circle, Clock, Flame, Users, ChefHat, Volume2, Sparkles, Check } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface RecipeData {
  id?: string;
  name: string;
  image?: string;
  cookTime?: number;
  cookingTime?: number;
  calories?: number;
  servings?: number;
  ingredientsList?: string[];
  ingredients?: string[];
  available_ingredients?: string[];
  missing_ingredients?: string[];
  instructions?: string[];
}

interface CookingModeModalProps {
  recipe: RecipeData | null;
  isOpen: boolean;
  onClose: () => void;
}

export const CookingModeModal: React.FC<CookingModeModalProps> = ({ recipe, isOpen, onClose }) => {
  if (!isOpen || !recipe) return null;

  const defaultMinutes = recipe.cookTime || recipe.cookingTime || 15;
  const [timeLeft, setTimeLeft] = useState<number>(defaultMinutes * 60);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [completedSteps, setCompletedSteps] = useState<number[]>([]);
  const [isFinished, setIsFinished] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<"steps" | "ingredients">("steps");

  const timerRef = useRef<any>(null);

  // Normalize instructions
  const rawInstructions = recipe.instructions || [];
  const instructions: string[] = Array.isArray(rawInstructions)
    ? rawInstructions
    : typeof rawInstructions === "string"
    ? (rawInstructions as string).split("\n").filter(Boolean)
    : [];

  const rawIngredients = recipe.ingredientsList || recipe.ingredients || [];
  const ingredients: string[] = Array.isArray(rawIngredients)
    ? rawIngredients
    : typeof rawIngredients === "string"
    ? (rawIngredients as string).split("\n").filter(Boolean)
    : [];

  // Reset timer if recipe changes
  useEffect(() => {
    setTimeLeft(defaultMinutes * 60);
    setIsRunning(false);
    setCompletedSteps([]);
    setIsFinished(false);
  }, [recipe, defaultMinutes]);

  // Timer interval
  useEffect(() => {
    if (isRunning && timeLeft > 0) {
      timerRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            clearInterval(timerRef.current);
            setIsRunning(false);
            playAlarmSound();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isRunning, timeLeft]);

  // Web Audio API beep sound (zero external dependencies)
  const playAlarmSound = () => {
    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContextClass) return;
      const ctx = new AudioContextClass();
      
      const playBeep = (freq: number, delay: number, dur: number) => {
        setTimeout(() => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = "sine";
          osc.frequency.setValueAtTime(freq, ctx.currentTime);
          gain.gain.setValueAtTime(0.3, ctx.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start();
          osc.stop(ctx.currentTime + dur);
        }, delay);
      };

      playBeep(880, 0, 0.25);
      playBeep(880, 300, 0.25);
      playBeep(1174, 600, 0.45);
    } catch (e) {
      console.warn("Web Audio API not supported", e);
    }
  };

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  const addTime = (secs: number) => {
    setTimeLeft((prev) => Math.max(0, prev + secs));
  };

  const toggleStep = (idx: number) => {
    setCompletedSteps((prev) =>
      prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]
    );
  };

  const totalSteps = instructions.length;
  const completedCount = completedSteps.length;
  const progressPercent = totalSteps > 0 ? Math.round((completedCount / totalSteps) * 100) : 0;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 md:p-6 bg-black/90 backdrop-blur-xl">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="relative w-full max-w-5xl h-[90vh] bg-[#0c0c0e] border border-white/10 rounded-3xl shadow-2xl flex flex-col overflow-hidden text-white"
        >
          {/* Header */}
          <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between bg-zinc-950/60 backdrop-blur-md">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                <ChefHat className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold uppercase tracking-widest text-emerald-400">Chế độ Vào Bếp</span>
                  <span className="text-xs text-zinc-500">•</span>
                  <span className="text-xs text-zinc-400">{completedCount}/{totalSteps} bước</span>
                </div>
                <h2 className="text-lg md:text-xl font-bold text-white truncate max-w-md md:max-w-xl">
                  {recipe.name}
                </h2>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={onClose}
                className="w-10 h-10 rounded-full bg-white/5 hover:bg-white/15 border border-white/10 flex items-center justify-center text-zinc-400 hover:text-white transition-colors"
                title="Đóng chế độ nấu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Body Content */}
          <div className="flex-1 overflow-hidden grid lg:grid-cols-12">
            
            {/* Left Column: Interactive Timer & Quick Info */}
            <div className="lg:col-span-5 border-b lg:border-b-0 lg:border-r border-white/10 p-6 flex flex-col justify-between bg-black/40">
              {/* Timer Block */}
              <div className="flex flex-col items-center justify-center py-4">
                <span className="text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-emerald-400" /> Đồng hồ đếm ngược nấu ăn
                </span>

                {/* Big Digital Clock */}
                <div className={`relative px-8 py-5 rounded-3xl border transition-all ${
                  timeLeft === 0
                    ? "bg-red-500/10 border-red-500/50 animate-pulse text-red-400"
                    : isRunning
                    ? "bg-emerald-500/10 border-emerald-500/40 text-emerald-300 shadow-[0_0_30px_rgba(16,185,129,0.15)]"
                    : "bg-white/5 border-white/10 text-white"
                }`}>
                  <div className="font-mono text-5xl md:text-6xl font-black tracking-tight text-center">
                    {formatTime(timeLeft)}
                  </div>
                  {timeLeft === 0 && (
                    <div className="text-center text-xs font-bold text-red-400 mt-2 uppercase tracking-wider flex items-center justify-center gap-1">
                      <Volume2 className="w-4 h-4 animate-bounce" /> Đã hoàn thành thời gian!
                    </div>
                  )}
                </div>

                {/* Timer Controls */}
                <div className="flex items-center gap-3 mt-5">
                  <button
                    onClick={() => setIsRunning(!isRunning)}
                    className={`px-6 py-3 rounded-full font-bold text-sm flex items-center gap-2 transition-all ${
                      isRunning
                        ? "bg-amber-500 text-black hover:bg-amber-400 shadow-lg"
                        : "bg-emerald-500 text-black hover:bg-emerald-400 shadow-lg shadow-emerald-500/20"
                    }`}
                  >
                    {isRunning ? (
                      <>
                        <Pause className="w-4 h-4 fill-current" /> Tạm dừng
                      </>
                    ) : (
                      <>
                        <Play className="w-4 h-4 fill-current" /> Bắt đầu nấu
                      </>
                    )}
                  </button>

                  <button
                    onClick={() => {
                      setIsRunning(false);
                      setTimeLeft(defaultMinutes * 60);
                    }}
                    className="p-3 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-300 hover:text-white transition-colors"
                    title="Đặt lại thời gian gốc"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                </div>

                {/* Quick Add Presets */}
                <div className="flex gap-2 mt-4">
                  <button
                    onClick={() => addTime(60)}
                    className="px-3 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/5 text-xs text-zinc-400 hover:text-white transition-colors"
                  >
                    +1 phút
                  </button>
                  <button
                    onClick={() => addTime(300)}
                    className="px-3 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/5 text-xs text-zinc-400 hover:text-white transition-colors"
                  >
                    +5 phút
                  </button>
                  <button
                    onClick={() => addTime(-60)}
                    className="px-3 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/5 text-xs text-zinc-400 hover:text-white transition-colors"
                  >
                    -1 phút
                  </button>
                </div>
              </div>

              {/* Step Progress Bar */}
              <div className="p-4 rounded-2xl bg-white/5 border border-white/5 mt-4">
                <div className="flex justify-between items-center text-xs font-semibold mb-2">
                  <span className="text-zinc-400">Tiến độ thực hiện</span>
                  <span className="text-emerald-400">{progressPercent}%</span>
                </div>
                <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-300"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
                <p className="text-[11px] text-zinc-500 mt-2 text-center">
                  {completedCount === totalSteps && totalSteps > 0
                    ? "🎉 Xuất sắc! Bạn đã hoàn thành toàn bộ các bước!"
                    : `Đã làm xong ${completedCount}/${totalSteps} bước. Cứ thong thả nhé!`}
                </p>
              </div>

              {/* Recipe Meta */}
              <div className="grid grid-cols-2 gap-3 mt-4 pt-4 border-t border-white/5 text-xs text-zinc-400">
                <div className="flex items-center gap-2">
                  <Flame className="w-4 h-4 text-orange-400" />
                  <span>{recipe.calories || 0} kcal</span>
                </div>
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-sky-400" />
                  <span>{recipe.servings || 1} khẩu phần</span>
                </div>
              </div>
            </div>

            {/* Right Column: Step Checklist & Ingredients Reference */}
            <div className="lg:col-span-7 flex flex-col h-full bg-[#0a0a0c]">
              
              {/* Tab Selector */}
              <div className="flex border-b border-white/10 px-6 pt-4 gap-4">
                <button
                  onClick={() => setActiveTab("steps")}
                  className={`pb-3 text-sm font-bold border-b-2 transition-all flex items-center gap-2 ${
                    activeTab === "steps"
                      ? "border-emerald-400 text-white"
                      : "border-transparent text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  <span>Các bước nấu</span>
                  <span className="px-2 py-0.5 rounded-full text-xs bg-white/10">{totalSteps}</span>
                </button>
                <button
                  onClick={() => setActiveTab("ingredients")}
                  className={`pb-3 text-sm font-bold border-b-2 transition-all flex items-center gap-2 ${
                    activeTab === "ingredients"
                      ? "border-emerald-400 text-white"
                      : "border-transparent text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  <span>Nguyên liệu</span>
                  <span className="px-2 py-0.5 rounded-full text-xs bg-white/10">{ingredients.length}</span>
                </button>
              </div>

              {/* Tab Body */}
              <div className="flex-1 overflow-y-auto p-6 space-y-4">
                {activeTab === "steps" ? (
                  instructions.length === 0 ? (
                    <div className="text-center py-16 text-zinc-500 text-sm">
                      Không có hướng dẫn chi tiết cho công thức này.
                    </div>
                  ) : (
                    instructions.map((step, idx) => {
                      const isDone = completedSteps.includes(idx);
                      return (
                        <div
                          key={idx}
                          onClick={() => toggleStep(idx)}
                          className={`p-4 rounded-2xl border transition-all cursor-pointer flex items-start gap-4 select-none ${
                            isDone
                              ? "bg-white/[0.02] border-white/5 opacity-60 line-through"
                              : "bg-white/5 border-white/10 hover:border-emerald-500/40 hover:bg-white/[0.08]"
                          }`}
                        >
                          <button
                            type="button"
                            className={`mt-0.5 w-6 h-6 rounded-full border flex items-center justify-center shrink-0 transition-all ${
                              isDone
                                ? "bg-emerald-500 border-emerald-500 text-black"
                                : "border-white/20 hover:border-emerald-400"
                            }`}
                          >
                            {isDone ? <Check className="w-3.5 h-3.5 stroke-[3]" /> : <span className="text-[10px] font-bold text-zinc-400">{idx + 1}</span>}
                          </button>

                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <span className={`text-xs font-bold uppercase tracking-wider ${isDone ? "text-zinc-500" : "text-emerald-400"}`}>
                                Bước {idx + 1}
                              </span>
                            </div>
                            <p className={`text-sm md:text-base leading-relaxed ${isDone ? "text-zinc-500" : "text-zinc-200"}`}>
                              {step}
                            </p>
                          </div>
                        </div>
                      );
                    })
                  )
                ) : (
                  <div className="space-y-4">
                    {recipe.available_ingredients && recipe.available_ingredients.length > 0 && (
                      <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-400 mb-3 flex items-center gap-1.5">
                          <CheckCircle2 className="w-4 h-4" /> Đã có sẵn trong bếp
                        </h4>
                        <ul className="space-y-2">
                          {recipe.available_ingredients.map((ing, i) => (
                            <li key={i} className="text-sm text-zinc-200 flex items-center gap-2">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                              <span>{ing}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {recipe.missing_ingredients && recipe.missing_ingredients.length > 0 && (
                      <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-amber-400 mb-3 flex items-center gap-1.5">
                          <Sparkles className="w-4 h-4" /> Cần chuẩn bị thêm / Gia vị
                        </h4>
                        <ul className="space-y-2">
                          {recipe.missing_ingredients.map((ing, i) => (
                            <li key={i} className="text-sm text-zinc-200 flex items-center gap-2">
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                              <span>{ing}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {(!recipe.available_ingredients || recipe.available_ingredients.length === 0) &&
                      (!recipe.missing_ingredients || recipe.missing_ingredients.length === 0) && (
                        <ul className="space-y-2">
                          {ingredients.map((ing, i) => (
                            <li key={i} className="text-sm text-zinc-300 flex items-center gap-2 p-3 bg-white/5 rounded-xl border border-white/5">
                              <span className="w-1.5 h-1.5 rounded-full bg-zinc-400" />
                              <span>{ing}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                  </div>
                )}
              </div>

              {/* Bottom Complete Action */}
              <div className="p-6 border-t border-white/10 flex items-center justify-between bg-black/40">
                <span className="text-xs text-zinc-400">
                  {completedCount === totalSteps && totalSteps > 0
                    ? "Món ăn đã sẵn sàng phục vụ! 🍽️"
                    : "Đánh dấu tất cả các bước khi bạn hoàn thành"}
                </span>
                <button
                  onClick={onClose}
                  className="px-6 py-2.5 rounded-full bg-white text-black font-bold text-sm hover:bg-zinc-200 transition-colors"
                >
                  Xong & Đóng
                </button>
              </div>

            </div>

          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
