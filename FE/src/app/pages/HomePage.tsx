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
  Users,
  Compass,
  ArrowRight,
  SlidersHorizontal,
  Lightbulb,
  Check
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { ReactLenis } from "lenis/react";
import { AnimatedPage } from "../components/AnimatedPage";
import { CookingModeModal } from "../components/CookingModeModal";

type MealTime = "Sáng" | "Trưa" | "Tối";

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

interface SampleFridge {
  id: string;
  title: string;
  tag: string;
  desc: string;
  imageUrl: string;
  ingredients: string[];
  boxes: BoundingBox[];
}

const SAMPLE_FRIDGES: SampleFridge[] = [
  {
    id: "sample_family",
    title: "Bữa cơm gia đình",
    tag: "Thịt & Rau củ",
    desc: "Thịt bò, Hành tây, Cà rốt, Cà chua",
    imageUrl: "https://images.unsplash.com/photo-1544025162-d76694265947?w=800",
    ingredients: ["Thịt bò", "Hành tây", "Cà rốt", "Cà chua"],
    boxes: [
      { name: "Thịt bò", name_en: "Beef", confidence: 92.4, rect: { x: 18, y: 35, w: 32, h: 42 } },
      { name: "Hành tây", name_en: "Onion", confidence: 88.1, rect: { x: 55, y: 22, w: 25, h: 28 } },
      { name: "Cà rốt", name_en: "Carrot", confidence: 85.3, rect: { x: 42, y: 55, w: 38, h: 32 } },
    ]
  },
  {
    id: "sample_healthy",
    title: "Eat Clean & Gym",
    tag: "Healthy Fit",
    desc: "Ức gà, Trứng gà, Rau cải, Cà chua bi",
    imageUrl: "https://images.unsplash.com/photo-1540420773420-3366772f4999?w=800",
    ingredients: ["Ức gà", "Trứng gà", "Rau cải", "Cà chua"],
    boxes: [
      { name: "Trứng gà", name_en: "Egg", confidence: 94.2, rect: { x: 22, y: 28, w: 28, h: 30 } },
      { name: "Rau cải", name_en: "Greens", confidence: 89.6, rect: { x: 50, y: 18, w: 42, h: 45 } },
      { name: "Cà chua", name_en: "Tomato", confidence: 87.8, rect: { x: 30, y: 58, w: 26, h: 28 } },
    ]
  },
  {
    id: "sample_dessert",
    title: "Tráng miệng & Năng lượng",
    tag: "Trái cây & Sinh tố",
    desc: "Chuối chín, Sữa tươi, Bơ sáp",
    imageUrl: "https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?w=800",
    ingredients: ["Chuối", "Sữa tươi", "Bơ"],
    boxes: [
      { name: "Chuối", name_en: "Banana", confidence: 95.8, rect: { x: 25, y: 25, w: 45, h: 48 } },
      { name: "Bơ", name_en: "Avocado", confidence: 86.4, rect: { x: 62, y: 48, w: 25, h: 32 } },
    ]
  }
];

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
  const [showPreferencesDrawer, setShowPreferencesDrawer] = useState(false);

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
          const file = new File([blob], "capture.jpg", { type: "image/jpeg" });
          setImageFile(file);
          runAnalysis(file);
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

  // Run analysis directly without annoying extra popups
  const runAnalysis = async (fileToAnalyze?: File) => {
    const file = fileToAnalyze || imageFile;
    if (!file) return;

    if (!localStorage.getItem("access_token")) {
      navigate("/auth");
      return;
    }

    setIsProcessing(true);
    const requestData = { mealTime, dietModes: userDiet, allergens: userAllergens };
    const formData = new FormData();
    formData.append("file", file);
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

      const mappedRecipes = (res.data.suggestions || []).map((r: any, i: number) => {
        const avail = r.available_ingredients || [];
        const missing = r.missing_ingredients || [];
        const matchPct = Math.round((avail.length / (avail.length + missing.length || 1)) * 100);

        return {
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
          protein: r.nutrition?.protein || 15,
          carbs: r.nutrition?.carbs || 25,
          fat: r.nutrition?.fat || 8,
          cookTime: r.cookingTime || 15,
          image: r.image || "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400",
          ingredientsList: r.ingredients || [],
          available_ingredients: avail,
          missing_ingredients: missing,
          matchPct: matchPct,
          instructions: r.instructions || [],
          servings: r.servings || 2,
        };
      });

      // Sort: 100% match dishes appear first!
      mappedRecipes.sort((a: any, b: any) => b.matchPct - a.matchPct);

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

  // Chọn ảnh mẫu để trải nghiệm ngay lập tức (Zero effort testing!)
  const handleSelectSample = async (sample: SampleFridge) => {
    setUploadedImage(sample.imageUrl);
    setIsProcessing(true);
    setDetectedBoxes(sample.boxes);
    setPantryIngredients(sample.ingredients);

    try {
      // Re-generate recipes based on sample ingredients
      const res = await api.post('/recipe/generate', {
        ingredients: sample.ingredients,
        dietModes: userDiet,
        allergens: userAllergens,
      });

      const mapped = (res.data.suggestions || []).map((r: any, i: number) => {
        const avail = r.available_ingredients || [];
        const missing = r.missing_ingredients || [];
        const matchPct = Math.round((avail.length / (avail.length + missing.length || 1)) * 100);

        return {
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
          protein: r.nutrition?.protein || 18,
          carbs: r.nutrition?.carbs || 22,
          fat: r.nutrition?.fat || 7,
          cookTime: r.cookingTime || 15,
          image: r.image || "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400",
          ingredientsList: r.ingredients || [],
          available_ingredients: avail,
          missing_ingredients: missing,
          matchPct: matchPct,
          instructions: r.instructions || [],
          servings: r.servings || 2,
        };
      });

      mapped.sort((a: any, b: any) => b.matchPct - a.matchPct);
      setSuggestedRecipes(mapped);
      setShowResults(true);

      setTimeout(() => {
        document.getElementById("pantry-section")?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 200);
    } catch (err) {
      console.error("Lỗi tải mẫu:", err);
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

      const mappedRecipes = (res.data.suggestions || []).map((r: any, i: number) => {
        const avail = r.available_ingredients || [];
        const missing = r.missing_ingredients || [];
        const matchPct = Math.round((avail.length / (avail.length + missing.length || 1)) * 100);

        return {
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
          available_ingredients: avail,
          missing_ingredients: missing,
          matchPct: matchPct,
          instructions: r.instructions || [],
          servings: r.servings || 2,
        };
      });

      mappedRecipes.sort((a: any, b: any) => b.matchPct - a.matchPct);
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
  const dietOptions = ["Gym", "Giảm cân", "Bệnh", "Ăn lành mạnh", "Ăn chay"];

  return (
    <ReactLenis root>
      <AnimatedPage>
        <div className="min-h-screen bg-[#090a0f] text-white selection:bg-amber-400 selection:text-black font-sans relative overflow-hidden pb-32">
          
          {/* Subtle warm ambient glows */}
          <div className="absolute top-0 left-1/4 w-[600px] h-[600px] bg-amber-500/5 rounded-full blur-[140px] pointer-events-none" />
          <div className="absolute top-1/3 right-1/4 w-[500px] h-[500px] bg-emerald-500/5 rounded-full blur-[140px] pointer-events-none" />

          <div className="relative z-10 max-w-[1360px] mx-auto pt-16 px-6 md:px-12">
            
            {/* HERO SECTION */}
            <div className="text-center mb-12 max-w-3xl mx-auto">
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs font-semibold uppercase tracking-wider mb-5">
                <ChefHat className="w-3.5 h-3.5 text-amber-400" />
                <span>Trợ lý Bếp Thông Minh • YOLOv8 Vision AI</span>
              </div>

              <h1 className="text-4xl md:text-6xl font-black tracking-tight text-white mb-4 leading-tight">
                Hôm nay tủ lạnh bạn có gì?
              </h1>
              
              <p className="text-base text-zinc-400 leading-relaxed max-w-2xl mx-auto">
                Chụp ảnh các nguyên liệu bạn đang có hoặc thử ngay với các ảnh mẫu thực tế bên dưới. AI sẽ tự động phân loại và gợi ý món ăn <strong className="text-emerald-400 font-semibold">nấu được ngay 100%</strong> mà không cần tốn công đi chợ.
              </p>
            </div>

            {/* PRESET SAMPLES BAR (Zero friction testing!) */}
            <div className="mb-10 max-w-5xl mx-auto">
              <div className="flex items-center justify-between mb-3 px-1">
                <span className="text-xs font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  Thử nhanh với ảnh mẫu thực tế (Nhấn 1 chạm):
                </span>
                <span className="text-[11px] text-zinc-500">Khỏi mất công tìm ảnh</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {SAMPLE_FRIDGES.map((sample) => (
                  <button
                    key={sample.id}
                    onClick={() => handleSelectSample(sample)}
                    className="p-4 rounded-2xl bg-[#11131a] hover:bg-[#161922] border border-white/10 hover:border-amber-400/50 transition-all flex items-center gap-4 text-left group shadow-lg"
                  >
                    <div className="w-16 h-16 rounded-xl overflow-hidden shrink-0 border border-white/10 relative">
                      <img
                        src={sample.imageUrl}
                        alt={sample.title}
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                      />
                      <div className="absolute inset-0 bg-black/20" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <span className="text-[10px] font-bold text-amber-400 uppercase tracking-wider block">
                        {sample.tag}
                      </span>
                      <h4 className="text-sm font-bold text-white truncate group-hover:text-amber-300 transition-colors">
                        {sample.title}
                      </h4>
                      <p className="text-[11px] text-zinc-400 truncate mt-0.5">
                        {sample.desc}
                      </p>
                    </div>

                    <ArrowRight className="w-4 h-4 text-zinc-600 group-hover:text-amber-400 transition-colors shrink-0" />
                  </button>
                ))}
              </div>
            </div>

            {/* UPLOAD & CONTROLS GRID */}
            <div className="grid lg:grid-cols-12 gap-6 max-w-5xl mx-auto">
              
              {/* Upload Box */}
              <div className="lg:col-span-8">
                <div
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  className={`relative min-h-[460px] rounded-[2rem] border flex flex-col items-center justify-center overflow-hidden transition-all duration-300 ${
                    isDragging
                      ? "border-amber-400 bg-amber-500/5 scale-[0.99]"
                      : "border-white/10 bg-[#0e1017] hover:border-white/20"
                  }`}
                >
                  {isProcessing && (
                    <div className="absolute inset-0 bg-black/90 backdrop-blur-md flex flex-col items-center justify-center z-50 p-6 text-center">
                      <div className="w-16 h-16 border-3 border-zinc-700 border-t-amber-400 rounded-full animate-spin mb-6" />
                      <p className="text-sm font-bold tracking-wider uppercase text-amber-300 animate-pulse">
                        Đang quét nguyên liệu qua YOLOv8...
                      </p>
                      <p className="text-xs text-zinc-400 mt-2 max-w-sm">
                        Tính toán tọa độ Bounding Box, so khớp độ tươi và lên thực đơn dinh dưỡng
                      </p>
                    </div>
                  )}

                  {isWebcamActive ? (
                    <div className="absolute inset-0 bg-black">
                      <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover scale-x-[-1]" />
                      <div className="absolute bottom-8 left-0 w-full flex justify-center gap-4 z-10">
                        <button
                          onClick={capturePhoto}
                          className="px-8 py-3 bg-white text-black rounded-full text-sm font-bold hover:scale-105 transition-transform"
                        >
                          Chụp ngay
                        </button>
                        <button
                          onClick={stopWebcam}
                          className="px-8 py-3 bg-black/60 text-white border border-white/20 rounded-full text-sm font-semibold backdrop-blur-md hover:bg-white/10 transition-colors"
                        >
                          Hủy
                        </button>
                      </div>
                    </div>
                  ) : uploadedImage ? (
                    <div className="relative w-full h-full min-h-[460px] flex flex-col items-center justify-center p-4">
                      
                      {/* Bounding Box Image Container */}
                      <div className="relative inline-block max-w-full max-h-[400px] rounded-2xl overflow-hidden shadow-2xl border border-white/10">
                        <img
                          src={uploadedImage}
                          alt="Uploaded Ingredients"
                          className="max-h-[400px] max-w-full w-auto h-auto object-contain block"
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
                                      : "border-2 border-emerald-400 bg-emerald-500/15 hover:border-emerald-300 hover:bg-emerald-400/25 z-10"
                                  }`}
                                  style={{
                                    left: `${box.rect.x}%`,
                                    top: `${box.rect.y}%`,
                                    width: `${box.rect.w}%`,
                                    height: `${box.rect.h}%`,
                                  }}
                                >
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

                      {/* Controls Bar */}
                      <div className="mt-4 flex flex-wrap items-center justify-center gap-3 z-20">
                        {detectedBoxes.length > 0 && (
                          <button
                            onClick={() => setShowBoxes(!showBoxes)}
                            className={`px-4 py-2 rounded-full text-xs font-semibold border flex items-center gap-1.5 transition-colors ${
                              showBoxes
                                ? "bg-emerald-500/20 border-emerald-500/40 text-emerald-300"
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
                          className="px-4 py-2 bg-white/10 hover:bg-white/20 border border-white/10 text-white rounded-full font-semibold text-xs transition-colors flex items-center gap-1.5"
                        >
                          <X className="w-3.5 h-3.5" /> Đổi ảnh khác
                        </button>
                      </div>

                    </div>
                  ) : (
                    <div className="flex flex-col items-center text-center p-8 z-10">
                      <div
                        className={`w-16 h-16 rounded-full flex items-center justify-center mb-5 transition-colors ${
                          isDragging ? "bg-amber-400 text-black" : "bg-white/5 border border-white/10 text-amber-400"
                        }`}
                      >
                        <ImagePlus className="w-7 h-7" />
                      </div>
                      
                      <h3 className="text-xl font-bold text-white mb-2">Thả ảnh nguyên liệu thực tế vào đây</h3>
                      <p className="text-xs text-zinc-400 mb-6 max-w-sm leading-relaxed">
                        Chụp ảnh nguyên liệu trong tủ lạnh hoặc trên mặt bàn bếp (JPG, PNG, WEBP)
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
                          className="px-6 py-2.5 bg-white text-black rounded-full text-xs font-bold hover:bg-zinc-200 transition-colors shadow-md"
                        >
                          Duyệt tệp ảnh
                        </button>
                        <button
                          onClick={startWebcam}
                          className="px-6 py-2.5 bg-[#141720] border border-white/10 text-white rounded-full text-xs font-semibold hover:bg-white/10 transition-colors flex items-center gap-1.5"
                        >
                          <Camera className="w-3.5 h-3.5" /> Chụp camera
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Sidebar Quick Settings */}
              <div className="lg:col-span-4 flex flex-col justify-between bg-[#0e1017] rounded-[2rem] p-6 border border-white/10">
                <div>
                  <div className="flex items-center justify-between mb-4 pb-3 border-b border-white/5">
                    <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                      Tùy chọn bữa ăn
                    </span>
                    <button
                      onClick={() => setShowPreferencesDrawer(!showPreferencesDrawer)}
                      className="text-xs text-amber-400 hover:text-amber-300 font-semibold flex items-center gap-1"
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5" /> Chế độ & Dị ứng
                    </button>
                  </div>

                  {/* Meal Times 3 Buttons */}
                  <div className="grid grid-cols-3 gap-2 mb-4">
                    {mealTimes.map((time) => (
                      <button
                        key={time}
                        onClick={() => setMealTime(time)}
                        className={`py-3 rounded-xl text-xs font-bold transition-all border ${
                          mealTime === time
                            ? "bg-amber-400 text-black border-amber-400 shadow-lg shadow-amber-500/20"
                            : "bg-[#141720] border-white/5 text-zinc-400 hover:text-white"
                        }`}
                      >
                        Bữa {time}
                      </button>
                    ))}
                  </div>

                  {/* Active Diets Summary */}
                  <div className="p-3.5 rounded-xl bg-white/[0.02] border border-white/5 space-y-2 text-xs">
                    <div className="flex justify-between items-center text-zinc-400">
                      <span>Chế độ ăn:</span>
                      <span className="font-semibold text-white">
                        {userDiet.length > 0 ? userDiet.join(", ") : "Bình thường"}
                      </span>
                    </div>
                    {userAllergens.length > 0 && (
                      <div className="flex justify-between items-center text-zinc-400">
                        <span>Kiêng kỵ:</span>
                        <span className="font-semibold text-red-400">{userAllergens.join(", ")}</span>
                      </div>
                    )}
                  </div>

                  {/* Expandable Preferences */}
                  <AnimatePresence>
                    {showPreferencesDrawer && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        className="mt-4 pt-4 border-t border-white/5 space-y-4 overflow-hidden"
                      >
                        <div>
                          <label className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider block mb-2">
                            Chọn chế độ ăn:
                          </label>
                          <div className="flex flex-wrap gap-1.5">
                            {dietOptions.map((opt) => (
                              <button
                                key={opt}
                                onClick={() => toggleDiet(opt)}
                                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${
                                  userDiet.includes(opt)
                                    ? "bg-white text-black border-white"
                                    : "bg-transparent text-zinc-400 border-white/10"
                                }`}
                              >
                                {opt}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div>
                          <label className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider block mb-1">
                            Thêm chất dị ứng:
                          </label>
                          <div className="flex gap-1.5">
                            <input
                              type="text"
                              value={allergenInput}
                              onChange={(e) => setAllergenInput(e.target.value)}
                              onKeyDown={(e) => e.key === "Enter" && addAllergen()}
                              placeholder="VD: Đậu phộng, tôm..."
                              className="flex-1 bg-black/60 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white outline-none"
                            />
                            <button
                              onClick={addAllergen}
                              className="px-3 bg-white/10 hover:bg-white/20 rounded-lg text-xs font-bold"
                            >
                              +
                            </button>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Primary Action Button */}
                <div className="mt-6">
                  <button
                    onClick={() => runAnalysis()}
                    disabled={!imageFile || isProcessing}
                    className="w-full py-4 rounded-full bg-gradient-to-r from-amber-400 via-amber-300 to-emerald-400 hover:from-amber-300 hover:to-emerald-300 text-black text-xs font-black uppercase tracking-wider disabled:opacity-30 disabled:cursor-not-allowed hover:scale-[1.01] active:scale-[0.99] transition-all flex items-center justify-center gap-2 shadow-xl shadow-amber-500/20"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>Phân tích nguyên liệu & Gợi ý món</span>
                  </button>
                </div>
              </div>

            </div>

            {/* SMART PANTRY EDITOR */}
            <AnimatePresence>
              {showResults && (
                <motion.div
                  id="pantry-section"
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 30 }}
                  className="mt-12 max-w-5xl mx-auto"
                >
                  <div className="bg-[#0e1017] border border-white/10 rounded-3xl p-6 md:p-8">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6 pb-6 border-b border-white/5">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-xs font-bold uppercase tracking-widest text-amber-400">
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
                          Bạn có thể xóa nguyên liệu nhận diện nhầm, hoặc thêm gia vị/thực phẩm bạn có (hành, tỏi, trứng...) để AI xếp hạng món ăn chuẩn xác nhất.
                        </p>
                      </div>

                      <button
                        onClick={handleRegenerateRecipes}
                        disabled={isRegenerating || pantryIngredients.length === 0}
                        className="px-6 py-3 rounded-full bg-amber-400 hover:bg-amber-300 text-black font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all disabled:opacity-40 disabled:cursor-not-allowed shadow-lg shadow-amber-500/20 shrink-0"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${isRegenerating ? "animate-spin" : ""}`} />
                        <span>{isRegenerating ? "Đang lên thực đơn..." : "Cập nhật & Đổi công thức"}</span>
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
                                boxMatchIdx !== -1 ? "bg-emerald-400" : "bg-amber-400"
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
                        className="flex-1 bg-black/60 border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white placeholder-zinc-500 focus:border-amber-400 outline-none transition-colors"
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

            {/* RESULTS SECTION - WITH PANTRY MATCH % */}
            <AnimatePresence>
              {showResults && (
                <motion.div
                  id="results-section"
                  initial={{ opacity: 0, y: 50 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 50 }}
                  className="mt-16 scroll-mt-20 max-w-5xl mx-auto"
                >
                  <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-4">
                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <span className="text-xs font-bold uppercase tracking-widest text-emerald-400">
                          Pantry Match Ranking
                        </span>
                        <span className="text-xs text-zinc-500">•</span>
                        <span className="text-xs text-zinc-400">{suggestedRecipes.length} món ăn phù hợp</span>
                      </div>
                      <h2 className="text-3xl md:text-4xl font-black text-white tracking-tight">
                        Món ăn tối ưu cho bạn hôm nay
                      </h2>
                    </div>
                  </div>

                  {/* Grid Recipe Cards */}
                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {suggestedRecipes.map((recipe, idx) => {
                      const isFullMatch = recipe.matchPct >= 90;
                      const isPartialMatch = recipe.matchPct >= 60 && recipe.matchPct < 90;

                      return (
                        <motion.div
                          key={recipe.id}
                          initial={{ opacity: 0, y: 30 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: idx * 0.1 }}
                          className="rounded-3xl overflow-hidden bg-[#0e1017] border border-white/10 flex flex-col justify-between hover:border-amber-400/40 transition-all duration-300 group shadow-xl"
                        >
                          <div>
                            {/* Card Image */}
                            <div className="relative h-52 overflow-hidden">
                              <img
                                src={recipe.image}
                                alt={recipe.name}
                                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                              />
                              <div className="absolute inset-0 bg-gradient-to-t from-[#0e1017] via-black/20 to-transparent" />

                              {/* Pantry Match Badge */}
                              <div className="absolute top-4 left-4">
                                <span className={`px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1.5 shadow-lg backdrop-blur-md ${
                                  isFullMatch
                                    ? "bg-emerald-500/90 text-black border border-emerald-400/50"
                                    : isPartialMatch
                                    ? "bg-amber-500/90 text-black border border-amber-400/50"
                                    : "bg-zinc-900/90 text-zinc-300 border border-white/10"
                                }`}>
                                  {isFullMatch ? (
                                    <>
                                      <CheckCircle2 className="w-3.5 h-3.5 fill-black text-emerald-400" />
                                      <span>Nấu được ngay (100%)</span>
                                    </>
                                  ) : (
                                    <>
                                      <Sparkles className="w-3.5 h-3.5 fill-black text-amber-300" />
                                      <span>Khớp {recipe.matchPct}%</span>
                                    </>
                                  )}
                                </span>
                              </div>

                              <div className="absolute top-4 right-4 flex items-center gap-2">
                                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-black/70 backdrop-blur-md border border-white/10 text-white flex items-center gap-1">
                                  <Clock className="w-3.5 h-3.5 text-amber-400" /> {recipe.cookTime}p
                                </span>
                              </div>
                            </div>

                            {/* Card Content */}
                            <div className="p-6">
                              <h3 className="text-xl font-bold text-white mb-2 group-hover:text-amber-400 transition-colors">
                                {recipe.name}
                              </h3>
                              <p className="text-xs text-zinc-400 line-clamp-2 mb-4 leading-relaxed">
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

                              {/* Macros Bar */}
                              <div className="p-3 bg-black/40 rounded-xl border border-white/5 space-y-1.5">
                                <div className="flex justify-between items-center text-[11px] text-zinc-400">
                                  <span className="flex items-center gap-1 font-semibold text-white">
                                    <Flame className="w-3.5 h-3.5 text-orange-400" /> {recipe.calories} kcal
                                  </span>
                                  <span className="text-zinc-500">P: {recipe.protein}g • C: {recipe.carbs}g • F: {recipe.fat}g</span>
                                </div>
                                <div className="w-full h-1.5 bg-white/10 rounded-full flex overflow-hidden">
                                  <div style={{ width: `${Math.min(100, (recipe.protein * 4 / recipe.calories) * 100)}%` }} className="bg-sky-400 h-full" title="Protein" />
                                  <div style={{ width: `${Math.min(100, (recipe.carbs * 4 / recipe.calories) * 100)}%` }} className="bg-amber-400 h-full" title="Carbs" />
                                  <div style={{ width: `${Math.min(100, (recipe.fat * 9 / recipe.calories) * 100)}%` }} className="bg-rose-400 h-full" title="Fat" />
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* Card Actions */}
                          <div className="p-6 pt-0 flex gap-2">
                            <button
                              onClick={(e) => handleOpenCookingMode(recipe, e)}
                              className="flex-1 py-3 rounded-2xl bg-amber-400 hover:bg-amber-300 text-black font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all shadow-md shadow-amber-500/10"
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
                      );
                    })}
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

        <style>{`
          .hide-scrollbar::-webkit-scrollbar { display: none; }
          .hide-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
        `}</style>
      </AnimatedPage>
    </ReactLenis>
  );
}
