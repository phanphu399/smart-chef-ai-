import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router";
import api from "../../service/api";
import {
  Upload,
  Camera,
  Flame,
  Clock,
  X,
  Plus,
  ImagePlus,
  ChevronRight,
  AlertCircle,
  Eye,
  EyeOff,
  Sparkles,
  RefreshCw,
  ChefHat,
  CheckCircle2,
  Users
} from "lucide-react";
import { motion, AnimatePresence, useScroll, useTransform } from "framer-motion";
import { ReactLenis } from "lenis/react";
import { AnimatedPage } from "../components/AnimatedPage";
import { CookingModeModal } from "../components/CookingModeModal";

type MealTime = "Sáng" | "Trưa" | "Tối" | null;

interface BoundingBox {
  name: string;
  name_en?: string;
  confidence: number;
  rect: {
    x: number;
    y: number;
    w: number;
    h: number;
  };
}

export function HomePage() {
  const navigate = useNavigate();

  const [imageFile, setImageFile] = useState<File | null>(null);
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isWebcamActive, setIsWebcamActive] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [mealTime, setMealTime] = useState<MealTime>("Trưa");
  const [userDiet, setUserDiet] = useState<string[]>([]);
  const [userAllergens, setUserAllergens] = useState<string[]>([]);
  const [allergenInput, setAllergenInput] = useState("");

  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [suggestedRecipes, setSuggestedRecipes] = useState<any[]>([]);
  const [detectedDetails, setDetectedDetails] = useState<any[]>([]);

  // Bounding box overlay & Smart Pantry states
  const [detectedBoxes, setDetectedBoxes] = useState<BoundingBox[]>([]);
  const [showBoxes, setShowBoxes] = useState<boolean>(true);
  const [hoveredBoxIndex, setHoveredBoxIndex] = useState<number | null>(null);
  const [pantryIngredients, setPantryIngredients] = useState<string[]>([]);
  const [newIngredientInput, setNewIngredientInput] = useState("");
  const [isRegenerating, setIsRegenerating] = useState(false);

  // Cooking Mode Modal
  const [selectedCookingRecipe, setSelectedCookingRecipe] = useState<any | null>(null);
  const [isCookingModalOpen, setIsCookingModalOpen] = useState(false);

  useEffect(() => {
    const fetchProfile = async () => {
      const token = localStorage.getItem("access_token");
      if (!token) return;
      try {
        const res = await api.get('/auth/me');
        setUserDiet(res.data.diet_modes || []);
        setUserAllergens(res.data.allergens || []);
      } catch (err) {}
    };
    fetchProfile();
  }, []);

  const startWebcam = async () => {
    setIsWebcamActive(true);
    setUploadedImage(null);
    setDetectedBoxes([]);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        streamRef.current = stream;
      }
    } catch (err) {
      setIsWebcamActive(false);
    }
  };

  const stopWebcam = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
    }
    setIsWebcamActive(false);
  };

  const capturePhoto = () => {
    if (videoRef.current) {
      const canvas = document.createElement("canvas");
      canvas.width = videoRef.current.videoWidth;
      canvas.height = videoRef.current.videoHeight;
      const ctx = canvas.getContext("2d");
      ctx?.drawImage(videoRef.current, 0, 0);
      const dataUrl = canvas.toDataURL("image/jpeg");
      setUploadedImage(dataUrl);
      fetch(dataUrl)
        .then((res) => res.blob())
        .then((blob) => {
          setImageFile(new File([blob], "capture.jpg", { type: "image/jpeg" }));
        });
      stopWebcam();
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) processFile(e.target.files[0]);
  };

  const processFile = (file: File) => {
    if (!file.type.startsWith("image/")) return;
    setImageFile(file);
    setDetectedBoxes([]);
    setShowResults(false);
    const reader = new FileReader();
    reader.onloadend = () => setUploadedImage(reader.result as string);
    reader.readAsDataURL(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) processFile(file);
  };

  const handlePrepareAnalyze = () => {
    if (!localStorage.getItem("access_token")) {
      navigate("/auth");
      return;
    }
    if (!imageFile) return;
    setShowConfirmModal(true);
  };

  const handleConfirmAndAnalyze = async () => {
    setShowConfirmModal(false);
    setIsProcessing(true);
    try {
      await api.put('/auth/me/preferences', { diet_modes: userDiet, allergens: userAllergens });
    } catch (err) {}

    const requestData = { mealTime, dietModes: userDiet, allergens: userAllergens };
    const formData = new FormData();
    formData.append("file", imageFile!);
    formData.append("data", JSON.stringify(requestData));

    try {
      const res = await api.post('/detect-ingredients', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      const details = res.data.details || [];
      const boxes: BoundingBox[] = res.data.boxes || [];
      const rawIngredients: string[] = res.data.ingredients || details.map((d: any) => d.name);

      setDetectedDetails(details);
      setDetectedBoxes(boxes);
      setPantryIngredients(rawIngredients);

      const mappedRecipes = (res.data.suggestions || []).map((r: any, i: number) => ({
        id: String(i + 1),
        name: r.name,
        reason: r.reason,
        calories:
          Math.round(
            (r.nutrition?.protein || 0) * 4 +
              (r.nutrition?.carbs || 0) * 4 +
              (r.nutrition?.fat || 0) * 9
          ) ||
          r.calories ||
          0,
        cookTime: r.cookingTime || 15,
        image: r.image || "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400",
        ingredientsList: r.ingredients || [],
        available_ingredients: r.available_ingredients || [],
        missing_ingredients: r.missing_ingredients || [],
        instructions: r.instructions || [],
        servings: r.servings || 2,
      }));

      setSuggestedRecipes(mappedRecipes);
      setShowResults(true);

      setTimeout(() => {
        document.getElementById("pantry-section")?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 300);
    } catch (err: any) {
      if (err.response?.status === 401) {
        localStorage.removeItem("access_token");
        navigate("/auth");
      }
    } finally {
      setIsProcessing(false);
    }
  };

  // Pantry: Add item
  const handleAddPantryItem = () => {
    const val = newIngredientInput.trim();
    if (!val) return;
    if (!pantryIngredients.some((i) => i.toLowerCase() === val.toLowerCase())) {
      setPantryIngredients([...pantryIngredients, val]);
    }
    setNewIngredientInput("");
  };

  // Pantry: Remove item
  const handleRemovePantryItem = (idx: number) => {
    setPantryIngredients(pantryIngredients.filter((_, i) => i !== idx));
  };

  // Pantry: Re-generate recipes based on current pantry list
  const handleRegenerateRecipes = async () => {
    if (pantryIngredients.length === 0) return;
    setIsRegenerating(true);
    try {
      const res = await api.post('/recipe/generate', {
        ingredients: pantryIngredients,
        dietModes: userDiet,
        allergens: userAllergens,
      });

      const mappedRecipes = (res.data.suggestions || []).map((r: any, i: number) => ({
        id: String(i + 1),
        name: r.name,
        reason: r.reason,
        calories:
          Math.round(
            (r.nutrition?.protein || 0) * 4 +
              (r.nutrition?.carbs || 0) * 4 +
              (r.nutrition?.fat || 0) * 9
          ) ||
          r.calories ||
          0,
        cookTime: r.cookingTime || 15,
        image: r.image || "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400",
        ingredientsList: r.ingredients || [],
        available_ingredients: r.available_ingredients || [],
        missing_ingredients: r.missing_ingredients || [],
        instructions: r.instructions || [],
        servings: r.servings || 2,
      }));

      setSuggestedRecipes(mappedRecipes);
      setShowResults(true);
    } catch (err) {
      console.error("Lỗi tạo lại công thức:", err);
    } finally {
      setIsRegenerating(false);
    }
  };

  const handleOpenCookingMode = (recipe: any, e?: React.MouseEvent) => {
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
            input_data: { mealTime, dietModes: userDiet, allergens: userAllergens },
            detected_ingredients: pantryIngredients.length > 0 ? pantryIngredients : detectedDetails.map((d) => d.name),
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

  const toggleDiet = (mode: string) =>
    setUserDiet((p) => (p.includes(mode) ? p.filter((m) => m !== mode) : [...p, mode]));
  const addAllergen = () => {
    if (allergenInput.trim() && !userAllergens.includes(allergenInput.trim())) {
      setUserAllergens([...userAllergens, allergenInput.trim()]);
    }
    setAllergenInput("");
  };

  const mealTimes: MealTime[] = ["Sáng", "Trưa", "Tối"];
  const dietOptions = ["Gym", "Giảm cân", "Bệnh", "Ăn lành mạnh", "Ăn chay"];

  // PARALLAX SCROLL EFFECTS
  const { scrollY } = useScroll();
  const yHeroText1 = useTransform(scrollY, [0, 800], [0, 150]);
  const yHeroText2 = useTransform(scrollY, [0, 800], [0, -50]);
  const opacityHero = useTransform(scrollY, [0, 400], [1, 0]);

  return (
    <ReactLenis root>
      <AnimatedPage>
        <div className="min-h-screen bg-black text-white selection:bg-white selection:text-black font-sans relative overflow-hidden pb-32">
          <div className="absolute inset-0 bg-dot-pattern opacity-20 pointer-events-none" />

          <div className="relative z-10 max-w-[1400px] mx-auto pt-24 px-6 md:px-12">
            
            {/* HERO SECTION WITH PARALLAX */}
            <motion.div style={{ opacity: opacityHero }} className="text-center mb-20 relative">
              <motion.h1
                style={{ y: yHeroText1 }}
                className="text-6xl md:text-[6.5rem] font-bold tracking-tighter leading-none mb-2"
              >
                Trí tuệ nhân tạo.
              </motion.h1>
              <motion.h1
                style={{ y: yHeroText2 }}
                className="text-6xl md:text-[6.5rem] font-bold tracking-tighter leading-none text-zinc-600"
              >
                Ẩm thực đích thực.
              </motion.h1>
              <p className="text-base md:text-lg text-zinc-400 max-w-2xl mx-auto font-medium mt-10">
                Tải lên ảnh nguyên liệu trong tủ lạnh của bạn. Hệ thống AI thị giác (YOLOv8) tự động nhận diện
                từng thành phần và thiết kế thực đơn phù hợp cho bạn.
              </p>
            </motion.div>

            {/* UPLOAD & CONFIG SECTION */}
            <div className="grid lg:grid-cols-12 gap-6 max-w-6xl mx-auto">
              
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="lg:col-span-8"
              >
                <div
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  className={`relative min-h-[500px] rounded-[2rem] border flex flex-col items-center justify-center overflow-hidden transition-all duration-500 ${
                    isDragging
                      ? "border-emerald-400 bg-white/5 scale-[0.99]"
                      : "border-white/10 bg-[#0A0A0A] hover:border-white/20"
                  }`}
                >
                  {isProcessing && (
                    <div className="absolute inset-0 bg-black/90 backdrop-blur-md flex flex-col items-center justify-center z-50">
                      <div className="w-14 h-14 border-2 border-zinc-700 border-t-emerald-400 rounded-full animate-spin mb-6" />
                      <p className="text-xs font-bold tracking-widest uppercase text-emerald-400 animate-pulse">
                        Đang nhận diện qua YOLOv8 & Lên thực đơn AI...
                      </p>
                      <p className="text-xs text-zinc-500 mt-2">Phân tích đối tượng thực phẩm & tính toán calo</p>
                    </div>
                  )}

                  {isWebcamActive ? (
                    <div className="absolute inset-0 bg-black">
                      <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover scale-x-[-1]" />
                      <div className="absolute bottom-8 left-0 w-full flex justify-center gap-4 z-10">
                        <button
                          onClick={capturePhoto}
                          className="px-8 py-3 bg-white text-black rounded-full text-sm font-semibold hover:scale-105 transition-transform"
                        >
                          Chụp ảnh
                        </button>
                        <button
                          onClick={stopWebcam}
                          className="px-8 py-3 bg-black/50 text-white border border-white/20 rounded-full text-sm font-semibold backdrop-blur-md hover:bg-white/10 transition-colors"
                        >
                          Hủy
                        </button>
                      </div>
                    </div>
                  ) : uploadedImage ? (
                    <div className="relative w-full h-full min-h-[500px] flex flex-col items-center justify-center p-4">
                      
                      {/* Image container that tightly wraps image so overlay coords match 100% */}
                      <div className="relative inline-block max-w-full max-h-[460px] rounded-2xl overflow-hidden shadow-2xl border border-white/10">
                        <img
                          src={uploadedImage}
                          alt="Uploaded Ingredients"
                          className="max-h-[460px] max-w-full w-auto h-auto object-contain block"
                        />

                        {/* Interactive Bounding Boxes Layer */}
                        {showBoxes && detectedBoxes.length > 0 && (
                          <div className="absolute inset-0 pointer-events-none">
                            {detectedBoxes.map((box, idx) => {
                              const isHovered = hoveredBoxIndex === idx;
                              return (
                                <div
                                  key={idx}
                                  onMouseEnter={() => setHoveredBoxIndex(idx)}
                                  onMouseLeave={() => setHoveredBoxIndex(null)}
                                  className={`absolute pointer-events-auto rounded-lg transition-all cursor-pointer ${
                                    isHovered
                                      ? "border-2 border-emerald-300 bg-emerald-400/25 ring-4 ring-emerald-400/30 scale-[1.01] z-30"
                                      : "border-2 border-emerald-400 bg-emerald-500/10 hover:border-emerald-300 hover:bg-emerald-400/20 z-10"
                                  }`}
                                  style={{
                                    left: `${box.rect.x}%`,
                                    top: `${box.rect.y}%`,
                                    width: `${box.rect.w}%`,
                                    height: `${box.rect.h}%`,
                                  }}
                                >
                                  {/* Label Badge */}
                                  <div className="absolute -top-6 left-0 bg-emerald-500 text-black font-extrabold text-[11px] px-2 py-0.5 rounded shadow-lg whitespace-nowrap flex items-center gap-1 z-40">
                                    <span>{box.name}</span>
                                    <span className="text-[10px] opacity-75">{box.confidence}%</span>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      {/* Overlay Controls */}
                      <div className="mt-4 flex flex-wrap items-center justify-center gap-3 z-20">
                        {detectedBoxes.length > 0 && (
                          <button
                            onClick={() => setShowBoxes(!showBoxes)}
                            className={`px-4 py-2 rounded-full text-xs font-semibold border flex items-center gap-1.5 transition-colors ${
                              showBoxes
                                ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
                                : "bg-white/5 border-white/10 text-zinc-400 hover:text-white"
                            }`}
                          >
                            {showBoxes ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                            <span>{showBoxes ? "Hiện Bounding Box" : "Ẩn Bounding Box"}</span>
                            <span className="px-1.5 py-0.2 bg-white/10 rounded-full text-[10px] font-bold">
                              {detectedBoxes.length}
                            </span>
                          </button>
                        )}

                        <button
                          onClick={() => {
                            setUploadedImage(null);
                            setImageFile(null);
                            setDetectedBoxes([]);
                            setShowResults(false);
                          }}
                          className="px-5 py-2 bg-white/10 hover:bg-white/20 border border-white/10 text-white rounded-full font-semibold text-xs transition-colors flex items-center gap-1.5"
                        >
                          <X className="w-3.5 h-3.5" /> Đổi ảnh khác
                        </button>
                      </div>

                    </div>
                  ) : (
                    <div className="flex flex-col items-center text-center p-8 z-10">
                      <div
                        className={`w-16 h-16 rounded-full flex items-center justify-center mb-6 transition-colors ${
                          isDragging ? "bg-white text-black" : "bg-white/5 border border-white/5 text-zinc-400"
                        }`}
                      >
                        <ImagePlus className="w-6 h-6" />
                      </div>
                      <h3 className="text-2xl font-bold text-white mb-2">Thả ảnh thực phẩm vào đây</h3>
                      <p className="text-sm text-zinc-500 mb-8 max-w-sm">
                        Chụp ảnh nguyên liệu trong tủ lạnh hoặc trên bàn bếp (JPG, PNG, WEBP)
                      </p>

                      <div className="flex gap-3">
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/*"
                          onChange={handleFileUpload}
                          className="hidden"
                        />
                        <button
                          onClick={() => fileInputRef.current?.click()}
                          className="px-6 py-3 bg-white text-black rounded-full text-sm font-semibold hover:bg-zinc-200 transition-colors"
                        >
                          Duyệt tệp ảnh
                        </button>
                        <button
                          onClick={startWebcam}
                          className="px-6 py-3 bg-[#0A0A0A] border border-white/10 text-white rounded-full text-sm font-semibold hover:bg-white/10 transition-colors flex items-center gap-2"
                        >
                          <Camera className="w-4 h-4" /> Dùng Camera
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </motion.div>

              {/* Meal Goals Sidebar */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="lg:col-span-4 flex flex-col gap-6"
              >
                <div className="bg-[#0A0A0A] rounded-[2rem] p-8 flex-1 border border-white/5 flex flex-col justify-between">
                  <div>
                    <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-widest mb-6">
                      Mục tiêu bữa ăn
                    </h3>
                    <div className="flex flex-col gap-3">
                      {mealTimes.map((time) => (
                        <button
                          key={time}
                          onClick={() => setMealTime(time)}
                          className={`px-6 py-4 rounded-2xl text-sm font-semibold transition-all border ${
                            mealTime === time
                              ? "bg-white text-black border-white shadow-lg"
                              : "bg-[#0A0A0A] border-white/10 text-zinc-400 hover:border-white/30 hover:text-white"
                          }`}
                        >
                          Bữa {time}
                        </button>
                      ))}
                    </div>

                    {userDiet.length > 0 && (
                      <div className="mt-6 pt-6 border-t border-white/5">
                        <span className="text-[11px] font-bold text-zinc-500 uppercase tracking-wider block mb-2">
                          Chế độ ăn của bạn:
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {userDiet.map((d) => (
                            <span key={d} className="px-2.5 py-1 rounded-full text-[11px] bg-white/5 border border-white/10 text-zinc-300">
                              {d}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  <button
                    onClick={handlePrepareAnalyze}
                    disabled={!imageFile || isProcessing}
                    className="w-full mt-6 py-4 rounded-full bg-emerald-400 hover:bg-emerald-300 text-black text-sm font-bold disabled:opacity-30 disabled:cursor-not-allowed hover:scale-[1.01] active:scale-[0.99] transition-transform flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20"
                  >
                    Phân tích qua YOLOv8 & Đề xuất món <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </motion.div>
            </div>

            {/* SMART PANTRY BAR */}
            <AnimatePresence>
              {showResults && (
                <motion.div
                  id="pantry-section"
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 30 }}
                  className="mt-12 max-w-6xl mx-auto"
                >
                  <div className="bg-[#0A0A0C] border border-white/10 rounded-3xl p-6 md:p-8">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6 pb-6 border-b border-white/5">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-xs font-bold uppercase tracking-widest text-emerald-400">
                            Smart Pantry Editor
                          </span>
                          <span className="text-xs text-zinc-500">•</span>
                          <span className="text-xs text-zinc-400">
                            {pantryIngredients.length} nguyên liệu sẵn có
                          </span>
                        </div>
                        <h3 className="text-xl md:text-2xl font-bold text-white">
                          Kho nguyên liệu trong gian bếp của bạn
                        </h3>
                        <p className="text-xs text-zinc-400 mt-1 max-w-2xl">
                          Bạn có thể xóa nguyên liệu AI nhận diện nhầm, hoặc thêm những thứ bạn có sẵn (như gia vị, tỏi, hành, trứng...) để hệ thống gợi ý thực đơn chuẩn xác nhất.
                        </p>
                      </div>

                      <button
                        onClick={handleRegenerateRecipes}
                        disabled={isRegenerating || pantryIngredients.length === 0}
                        className="px-6 py-3 rounded-full bg-emerald-400 hover:bg-emerald-300 text-black font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all disabled:opacity-40 disabled:cursor-not-allowed shadow-lg shadow-emerald-500/20 shrink-0"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${isRegenerating ? "animate-spin" : ""}`} />
                        <span>{isRegenerating ? "Đang lên thực đơn mới..." : "Cập nhật & Tạo lại công thức"}</span>
                      </button>
                    </div>

                    {/* Pantry Chips */}
                    <div className="flex flex-wrap items-center gap-2.5 mb-5">
                      {pantryIngredients.map((item, idx) => {
                        const boxMatchIdx = detectedBoxes.findIndex(
                          (b) => b.name.toLowerCase() === item.toLowerCase()
                        );
                        return (
                          <span
                            key={idx}
                            onMouseEnter={() => {
                              if (boxMatchIdx !== -1) setHoveredBoxIndex(boxMatchIdx);
                            }}
                            onMouseLeave={() => setHoveredBoxIndex(null)}
                            className={`group pl-3.5 pr-2 py-2 rounded-2xl border text-xs font-semibold text-white flex items-center gap-2 transition-all ${
                              boxMatchIdx !== -1
                                ? "bg-emerald-500/10 border-emerald-500/30 hover:border-emerald-400"
                                : "bg-white/5 border-white/10 hover:border-white/30"
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                boxMatchIdx !== -1 ? "bg-emerald-400" : "bg-sky-400"
                              }`}
                            />
                            <span>{item}</span>
                            <button
                              onClick={() => handleRemovePantryItem(idx)}
                              className="p-1 rounded-full text-zinc-500 hover:text-white hover:bg-white/10 transition-colors"
                              title={`Xóa ${item}`}
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </span>
                        );
                      })}

                      {pantryIngredients.length === 0 && (
                        <span className="text-zinc-500 text-sm italic py-2">
                          Chưa có nguyên liệu nào. Hãy nhập thêm vào ô bên dưới!
                        </span>
                      )}
                    </div>

                    {/* Add new ingredient input */}
                    <div className="flex gap-2 max-w-lg">
                      <input
                        type="text"
                        value={newIngredientInput}
                        onChange={(e) => setNewIngredientInput(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleAddPantryItem()}
                        placeholder="+ Thêm nguyên liệu có sẵn (vd: Hành lá, Trứng gà, Tiêu...)"
                        className="flex-1 bg-black/60 border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white placeholder-zinc-500 focus:border-emerald-400 outline-none transition-colors"
                      />
                      <button
                        onClick={handleAddPantryItem}
                        className="px-4 py-2.5 bg-white/10 hover:bg-white/20 border border-white/10 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" /> Thêm vào bếp
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* RESULTS SECTION - CINEMATIC CARDS */}
            <AnimatePresence>
              {showResults && (
                <motion.div
                  id="results-section"
                  initial={{ opacity: 0, y: 50 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 50 }}
                  className="mt-16 scroll-mt-20 max-w-6xl mx-auto"
                >
                  <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-4">
                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <span className="text-xs font-bold uppercase tracking-widest text-emerald-400">
                          AI Recipe Suggestions
                        </span>
                        <span className="text-xs text-zinc-500">•</span>
                        <span className="text-xs text-zinc-400">{suggestedRecipes.length} món ăn phù hợp</span>
                      </div>
                      <h2 className="text-3xl md:text-4xl font-bold text-white tracking-tight">
                        Thực đơn chế biến hôm nay
                      </h2>
                    </div>
                  </div>

                  {/* Horizontal Scroll / Grid Cards */}
                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {suggestedRecipes.map((recipe, idx) => (
                      <motion.div
                        key={recipe.id}
                        initial={{ opacity: 0, y: 30 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: idx * 0.1 }}
                        className="rounded-3xl overflow-hidden bg-[#0A0A0C] border border-white/10 flex flex-col justify-between hover:border-emerald-500/40 transition-all duration-300 group"
                      >
                        <div>
                          {/* Image Header */}
                          <div className="relative h-56 overflow-hidden">
                            <img
                              src={recipe.image}
                              alt={recipe.name}
                              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0C] via-transparent to-transparent opacity-90" />

                            <div className="absolute top-4 right-4 flex items-center gap-2">
                              <span className="px-3 py-1 rounded-full text-xs font-semibold bg-black/70 backdrop-blur-md border border-white/10 text-white flex items-center gap-1">
                                <Clock className="w-3.5 h-3.5 text-emerald-400" /> {recipe.cookTime}p
                              </span>
                            </div>
                          </div>

                          {/* Content Body */}
                          <div className="p-6">
                            <h3 className="text-xl font-bold text-white mb-2 group-hover:text-emerald-400 transition-colors">
                              {recipe.name}
                            </h3>
                            <p className="text-xs text-zinc-400 line-clamp-2 mb-4 leading-relaxed">
                              {recipe.reason}
                            </p>

                            {/* Pantry Match Highlights */}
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

                            {/* Nutrition Pills */}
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
                            onClick={(e) => handleOpenCookingMode(recipe, e)}
                            className="flex-1 py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all shadow-md shadow-emerald-500/10"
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
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

          </div>

          {/* Cooking Mode Modal */}
          <CookingModeModal
            recipe={selectedCookingRecipe}
            isOpen={isCookingModalOpen}
            onClose={() => setIsCookingModalOpen(false)}
          />

          {/* Modal Xác nhận Phân tích */}
          <AnimatePresence>
            {showConfirmModal && (
              <>
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="fixed inset-0 bg-black/80 backdrop-blur-sm z-40"
                />
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className="bg-[#0A0A0A] border border-white/10 rounded-3xl w-full max-w-xl overflow-hidden shadow-2xl"
                  >
                    <div className="p-6 border-b border-white/5 flex justify-between items-center">
                      <h3 className="text-lg font-bold text-white">Xác nhận cấu hình phân tích</h3>
                      <button
                        onClick={() => setShowConfirmModal(false)}
                        className="text-zinc-500 hover:text-white transition-colors"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>
                    <div className="p-8 space-y-8">
                      <div>
                        <label className="text-xs font-bold text-zinc-500 uppercase tracking-widest block mb-4">
                          Chế độ ăn của bạn
                        </label>
                        <div className="flex flex-wrap gap-2">
                          {dietOptions.map((opt) => (
                            <button
                              key={opt}
                              onClick={() => toggleDiet(opt)}
                              className={`px-4 py-2 rounded-full text-xs font-semibold transition-colors border ${
                                userDiet.includes(opt)
                                  ? "bg-white text-black border-white"
                                  : "bg-transparent text-zinc-400 border-white/10 hover:border-white/30"
                              }`}
                            >
                              {opt}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div>
                        <label className="text-xs font-bold text-zinc-500 uppercase tracking-widest block mb-4">
                          Dị ứng / Loại trừ
                        </label>
                        <div className="flex gap-2 mb-4">
                          <input
                            type="text"
                            value={allergenInput}
                            onChange={(e) => setAllergenInput(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && addAllergen()}
                            placeholder="Thêm nguyên liệu..."
                            className="flex-1 bg-[#0A0A0A] border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:border-white/30 outline-none transition-colors"
                          />
                          <button
                            onClick={addAllergen}
                            className="px-5 bg-white/5 hover:bg-white/10 border border-white/10 text-white rounded-xl transition-colors"
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {userAllergens.map((a) => (
                            <span
                              key={a}
                              className="px-3 py-1.5 bg-white/5 border border-white/10 text-zinc-300 rounded-full text-xs font-medium flex items-center gap-1.5"
                            >
                              {a}{" "}
                              <X
                                className="w-3 h-3 cursor-pointer hover:text-white"
                                onClick={() => setUserAllergens(userAllergens.filter((i) => i !== a))}
                              />
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                    <div className="p-6 border-t border-white/5 flex gap-3">
                      <button
                        onClick={() => setShowConfirmModal(false)}
                        className="flex-1 py-3.5 rounded-full text-zinc-400 font-semibold hover:text-white hover:bg-white/5 transition-colors text-sm"
                      >
                        Hủy
                      </button>
                      <button
                        onClick={handleConfirmAndAnalyze}
                        className="flex-1 py-3.5 bg-white text-black rounded-full font-bold hover:bg-zinc-200 transition-colors text-sm"
                      >
                        Bắt đầu phân tích
                      </button>
                    </div>
                  </motion.div>
                </div>
              </>
            )}
          </AnimatePresence>

        </div>

        <style>{`
          .hide-scrollbar::-webkit-scrollbar { display: none; }
          .hide-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
        `}</style>
      </AnimatedPage>
    </ReactLenis>
  );
}
