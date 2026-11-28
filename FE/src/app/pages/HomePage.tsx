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
  Eye,
  EyeOff,
  Sparkles,
  RefreshCw,
  ChefHat,
  CheckCircle2,
  Users,
  AlertCircle
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { ReactLenis } from "lenis/react";
import { AnimatedPage } from "../components/AnimatedPage";
import { CookingModeModal } from "../components/CookingModeModal";

type MealTime = "Sáng" | "Trưa" | "Tối";

interface BoundingBox {
  id?: string;
  name: string;
  raw?: string;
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

  const [showResults, setShowResults] = useState(false);
  const [suggestedRecipes, setSuggestedRecipes] = useState<any[]>([]);
  const [detectedDetails, setDetectedDetails] = useState<any[]>([]);

  // Bounding box overlay & ingredients management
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
          const file = new File([blob], "capture.jpg", { type: "image/jpeg" });
          setImageFile(file);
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

  // Run analysis with YOLOv8 & Groq AI
  const runAnalysis = async () => {
    if (!imageFile) return;

    if (!localStorage.getItem("access_token")) {
      navigate("/auth");
      return;
    }

    setIsProcessing(true);
    const requestData = { mealTime, dietModes: userDiet, allergens: userAllergens };
    const formData = new FormData();
    formData.append("file", imageFile);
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
          250,
        protein: r.nutrition?.protein || 15,
        carbs: r.nutrition?.carbs || 25,
        fat: r.nutrition?.fat || 8,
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
        document.getElementById("results-section")?.scrollIntoView({ behavior: 'smooth', block: 'start' });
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

  // Pantry: Re-generate recipes based on current ingredients list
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
          250,
        protein: r.nutrition?.protein || 15,
        carbs: r.nutrition?.carbs || 25,
        fat: r.nutrition?.fat || 8,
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
  const dietOptions = ["Gym", "Giảm cân", "Ăn lành mạnh", "Ăn chay"];

  return (
    <ReactLenis root>
      <AnimatedPage>
        <div className="min-h-screen bg-[#090a0f] text-white selection:bg-amber-400 selection:text-black font-sans pb-32">
          
          <div className="max-w-5xl mx-auto pt-12 px-6">
            
            {/* Header / Hero */}
            <div className="mb-10 text-center">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-400 mb-2 block">
                Mô hình thị giác máy tính YOLOv8 • 65 Nhóm thực phẩm
              </span>
              <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight text-white mb-3">
                Nhận diện thực phẩm & Gợi ý món ăn
              </h1>
              <p className="text-sm text-zinc-400 max-w-2xl mx-auto leading-relaxed">
                Tải lên ảnh chụp các nguyên liệu thực phẩm (thịt, cá, rau, củ, quả...). Hệ thống AI sẽ nhận diện các thành phần và gợi ý công thức chế biến phù hợp nhất.
              </p>
            </div>

            {/* Main Interactive Grid */}
            <div className="grid lg:grid-cols-12 gap-6 items-start">
              
              {/* Left Column: Image Canvas & Upload Box */}
              <div className="lg:col-span-8 space-y-4">
                <div
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  className={`relative min-h-[380px] rounded-3xl border flex flex-col items-center justify-center transition-all ${
                    isDragging
                      ? "border-emerald-400 bg-emerald-500/10 scale-[0.99]"
                      : "border-white/10 bg-[#0e1017] hover:border-white/20"
                  }`}
                >
                  {isProcessing && (
                    <div className="absolute inset-0 bg-black/85 backdrop-blur-sm rounded-3xl flex flex-col items-center justify-center z-50 p-6 text-center">
                      <div className="w-12 h-12 border-3 border-zinc-700 border-t-emerald-400 rounded-full animate-spin mb-4" />
                      <p className="text-xs font-bold uppercase tracking-wider text-emerald-300 animate-pulse">
                        Đang phân tích hình ảnh qua YOLOv8...
                      </p>
                      <p className="text-xs text-zinc-500 mt-1">Đang nhận diện các nhóm thực phẩm và tổng hợp công thức</p>
                    </div>
                  )}

                  {isWebcamActive ? (
                    <div className="absolute inset-0 bg-black rounded-3xl overflow-hidden">
                      <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover scale-x-[-1]" />
                      <div className="absolute bottom-6 left-0 w-full flex justify-center gap-3 z-10">
                        <button
                          onClick={capturePhoto}
                          className="px-6 py-2.5 bg-emerald-400 text-black rounded-full text-xs font-bold hover:scale-105 transition-transform"
                        >
                          Chụp ảnh
                        </button>
                        <button
                          onClick={stopWebcam}
                          className="px-6 py-2.5 bg-black/60 text-white border border-white/20 rounded-full text-xs font-semibold backdrop-blur-md hover:bg-white/10 transition-colors"
                        >
                          Hủy
                        </button>
                      </div>
                    </div>
                  ) : uploadedImage ? (
                    <div className="relative w-full h-full p-4 flex flex-col items-center justify-center">
                      
                      {/* Image Preview Container with Exact Bounding Boxes */}
                      <div className="relative inline-block max-w-full max-h-[360px] rounded-2xl overflow-visible shadow-2xl border border-white/10">
                        <img
                          src={uploadedImage}
                          alt="Uploaded Ingredients"
                          className="max-h-[360px] max-w-full w-auto h-auto object-contain rounded-2xl block"
                        />

                        {/* Bounding Box Layer */}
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
                                      ? "border-2 border-emerald-300 bg-emerald-400/30 ring-2 ring-emerald-400/50 scale-[1.01] z-30"
                                      : "border-2 border-emerald-400 bg-emerald-500/15 hover:border-emerald-300 hover:bg-emerald-400/25 z-10"
                                  }`}
                                  style={{
                                    left: `${box.rect.x}%`,
                                    top: `${box.rect.y}%`,
                                    width: `${box.rect.w}%`,
                                    height: `${box.rect.h}%`,
                                  }}
                                >
                                  <div className="absolute -top-6 left-0 bg-emerald-500 text-black font-extrabold text-[11px] px-2 py-0.5 rounded shadow whitespace-nowrap flex items-center gap-1 z-40">
                                    <span>{box.name}</span>
                                    <span className="text-[10px] opacity-80">{box.confidence}%</span>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      {/* Controls Below Image */}
                      <div className="mt-4 flex items-center gap-3">
                        {detectedBoxes.length > 0 && (
                          <button
                            onClick={() => setShowBoxes(!showBoxes)}
                            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border flex items-center gap-1.5 transition-colors ${
                              showBoxes
                                ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
                                : "bg-white/5 border-white/10 text-zinc-400 hover:text-white"
                            }`}
                          >
                            {showBoxes ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                            <span>{showBoxes ? "Hiện khung" : "Ẩn khung"}</span>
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
                          className="px-4 py-1.5 bg-white/10 hover:bg-white/20 border border-white/10 text-white rounded-full font-semibold text-xs transition-colors flex items-center gap-1.5"
                        >
                          <X className="w-3.5 h-3.5" /> Chọn ảnh khác
                        </button>
                      </div>

                    </div>
                  ) : (
                    <div className="flex flex-col items-center text-center p-8">
                      <div
                        className={`w-14 h-14 rounded-2xl flex items-center justify-center mb-4 transition-colors ${
                          isDragging ? "bg-emerald-400 text-black" : "bg-white/5 border border-white/10 text-zinc-400"
                        }`}
                      >
                        <ImagePlus className="w-6 h-6" />
                      </div>
                      
                      <h3 className="text-lg font-bold text-white mb-1">Kéo thả ảnh nguyên liệu vào đây</h3>
                      <p className="text-xs text-zinc-400 mb-6 max-w-sm leading-relaxed">
                        Chụp ảnh nguyên liệu tươi (thịt, cá, rau, trứng...) trên bàn bếp hoặc trong đĩa (JPG, PNG, WEBP)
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
                          className="px-5 py-2.5 bg-white text-black rounded-full text-xs font-bold hover:bg-zinc-200 transition-colors shadow-md"
                        >
                          Tải ảnh từ máy
                        </button>
                        <button
                          onClick={startWebcam}
                          className="px-5 py-2.5 bg-[#141720] border border-white/10 text-white rounded-full text-xs font-semibold hover:bg-white/10 transition-colors flex items-center gap-1.5"
                        >
                          <Camera className="w-3.5 h-3.5" /> Mở Camera
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Right Column: Parameters & Execution */}
              <div className="lg:col-span-4 bg-[#0e1017] rounded-3xl p-6 border border-white/10 flex flex-col justify-between space-y-6">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-zinc-400 block mb-3">
                    Mục tiêu bữa ăn
                  </span>
                  
                  {/* Meal Times 3 Buttons */}
                  <div className="grid grid-cols-3 gap-2 mb-6">
                    {mealTimes.map((time) => (
                      <button
                        key={time}
                        onClick={() => setMealTime(time)}
                        className={`py-2.5 rounded-xl text-xs font-bold transition-all border ${
                          mealTime === time
                            ? "bg-emerald-400 text-black border-emerald-400 shadow-md shadow-emerald-500/20"
                            : "bg-[#141720] border-white/5 text-zinc-400 hover:text-white"
                        }`}
                      >
                        Bữa {time}
                      </button>
                    ))}
                  </div>

                  {/* Diet Modes */}
                  <div className="mb-6">
                    <span className="text-xs font-bold uppercase tracking-wider text-zinc-400 block mb-2">
                      Chế độ ăn ưu tiên:
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {dietOptions.map((opt) => (
                        <button
                          key={opt}
                          onClick={() => toggleDiet(opt)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors ${
                            userDiet.includes(opt)
                              ? "bg-white text-black border-white font-bold"
                              : "bg-white/[0.03] text-zinc-400 border-white/10 hover:text-white"
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Allergen Inputs */}
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-zinc-400 block mb-2">
                      Dị ứng / Kiêng kỵ:
                    </span>
                    <div className="flex gap-2 mb-2">
                      <input
                        type="text"
                        value={allergenInput}
                        onChange={(e) => setAllergenInput(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && addAllergen()}
                        placeholder="VD: Đậu phộng, tôm..."
                        className="flex-1 bg-black/50 border border-white/10 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-emerald-400"
                      />
                      <button
                        onClick={addAllergen}
                        className="px-3 bg-white/10 hover:bg-white/20 rounded-xl text-xs font-bold text-white"
                      >
                        +
                      </button>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {userAllergens.map((al) => (
                        <span
                          key={al}
                          className="px-2.5 py-1 bg-red-500/10 border border-red-500/20 text-red-400 rounded-lg text-[11px] font-medium flex items-center gap-1"
                        >
                          {al}
                          <X
                            className="w-3 h-3 cursor-pointer hover:text-red-300"
                            onClick={() => setUserAllergens(userAllergens.filter((a) => a !== al))}
                          />
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Primary Button */}
                <div>
                  <button
                    onClick={runAnalysis}
                    disabled={!imageFile || isProcessing}
                    className="w-full py-4 rounded-2xl bg-emerald-400 hover:bg-emerald-300 text-black text-xs font-black uppercase tracking-wider disabled:opacity-30 disabled:cursor-not-allowed hover:scale-[1.01] active:scale-[0.99] transition-all flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>Phân tích nguyên liệu & Đề xuất món</span>
                  </button>
                </div>
              </div>

            </div>

            {/* RESULTS SECTION */}
            <AnimatePresence>
              {showResults && (
                <motion.div
                  id="results-section"
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 30 }}
                  className="mt-14 space-y-8"
                >
                  
                  {/* Detected Ingredients Bar */}
                  <div className="bg-[#0e1017] border border-white/10 rounded-3xl p-6 md:p-8">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6 pb-6 border-b border-white/5">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-xs font-bold uppercase tracking-widest text-emerald-400">
                            Nguyên liệu đã nhận diện ({pantryIngredients.length})
                          </span>
                        </div>
                        <h3 className="text-xl font-bold text-white">
                          Danh sách nguyên liệu phát hiện được
                        </h3>
                        <p className="text-xs text-zinc-400 mt-1">
                          Bấm dấu ✕ để xóa nếu AI phát hiện sai, hoặc thêm các gia vị bạn có để gợi ý chính xác hơn.
                        </p>
                      </div>

                      <button
                        onClick={handleRegenerateRecipes}
                        disabled={isRegenerating || pantryIngredients.length === 0}
                        className="px-5 py-2.5 rounded-full bg-emerald-400 hover:bg-emerald-300 text-black font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all disabled:opacity-40 disabled:cursor-not-allowed shadow-md shadow-emerald-500/20 shrink-0"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${isRegenerating ? "animate-spin" : ""}`} />
                        <span>{isRegenerating ? "Đang tạo lại..." : "Cập nhật công thức"}</span>
                      </button>
                    </div>

                    {/* Ingredient Chips */}
                    <div className="flex flex-wrap items-center gap-2 mb-5">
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
                            className={`pl-3 pr-2 py-1.5 rounded-xl border text-xs font-semibold text-white flex items-center gap-2 transition-all ${
                              boxMatchIdx !== -1
                                ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                                : "bg-white/5 border-white/10"
                            }`}
                          >
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                            <span>{item}</span>
                            <button
                              onClick={() => handleRemovePantryItem(idx)}
                              className="p-0.5 rounded-full text-zinc-500 hover:text-white transition-colors"
                              title={`Xóa ${item}`}
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </span>
                        );
                      })}

                      {pantryIngredients.length === 0 && (
                        <span className="text-zinc-500 text-xs italic py-1">
                          Chưa có nguyên liệu nào. Hãy thêm vào bên dưới!
                        </span>
                      )}
                    </div>

                    {/* Add ingredient input */}
                    <div className="flex gap-2 max-w-md">
                      <input
                        type="text"
                        value={newIngredientInput}
                        onChange={(e) => setNewIngredientInput(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleAddPantryItem()}
                        placeholder="+ Thêm nguyên liệu có sẵn (vd: Hành lá, Trứng gà, Tiêu...)"
                        className="flex-1 bg-black/50 border border-white/10 rounded-xl px-3 py-2 text-xs text-white placeholder-zinc-500 focus:border-emerald-400 outline-none transition-colors"
                      />
                      <button
                        onClick={handleAddPantryItem}
                        className="px-4 py-2 bg-white/10 hover:bg-white/20 border border-white/10 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" /> Thêm
                      </button>
                    </div>
                  </div>

                  {/* Recipe Cards Grid */}
                  <div>
                    <div className="flex items-center gap-2 mb-6">
                      <span className="text-xs font-bold uppercase tracking-widest text-emerald-400">
                        Đề xuất công thức phù hợp ({suggestedRecipes.length} món)
                      </span>
                    </div>

                    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {suggestedRecipes.map((recipe, idx) => (
                        <motion.div
                          key={recipe.id}
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: idx * 0.1 }}
                          className="rounded-3xl overflow-hidden bg-[#0e1017] border border-white/10 flex flex-col justify-between hover:border-emerald-400/40 transition-all duration-300 group shadow-lg"
                        >
                          <div>
                            {/* Card Image */}
                            <div className="relative h-48 overflow-hidden">
                              <img
                                src={recipe.image}
                                alt={recipe.name}
                                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                              />
                              <div className="absolute inset-0 bg-gradient-to-t from-[#0e1017] via-transparent to-transparent opacity-90" />

                              <div className="absolute top-3 right-3 flex items-center gap-2">
                                <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-black/70 backdrop-blur-md border border-white/10 text-white flex items-center gap-1">
                                  <Clock className="w-3 h-3 text-emerald-400" /> {recipe.cookTime}p
                                </span>
                              </div>
                            </div>

                            {/* Card Content */}
                            <div className="p-6">
                              <h3 className="text-lg font-bold text-white mb-1.5 group-hover:text-emerald-400 transition-colors">
                                {recipe.name}
                              </h3>
                              <p className="text-xs text-zinc-400 line-clamp-2 mb-4 leading-relaxed">
                                {recipe.reason}
                              </p>

                              {/* Ingredients Breakdown */}
                              <div className="space-y-1.5 mb-4 pt-3 border-t border-white/5 text-xs">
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
                              onClick={(e) => handleOpenCookingMode(recipe, e)}
                              className="flex-1 py-3 rounded-2xl bg-emerald-400 hover:bg-emerald-300 text-black font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all shadow-md shadow-emerald-500/10"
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

        </div>
      </AnimatedPage>
    </ReactLenis>
  );
}
