import { useState, useRef, useEffect } from "react";
import { useNavigate, Link } from "react-router";
import api from "../../service/api";
import {
  Upload,
  Camera,
  Flame,
  Clock,
  X,
  Plus,
  ImagePlus,
  Eye,
  EyeOff,
  Sparkles,
  RefreshCw,
  ChefHat,
  CheckCircle2,
  Users,
  Search,
  PenTool,
  SlidersHorizontal,
  ChevronRight,
  Heart
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { AnimatedPage } from "../components/AnimatedPage";
import { CookingModeModal } from "../components/CookingModeModal";
import { getFavorites, toggleFavorite } from "../utils/favorites";
import {
  getScanSession,
  updateScanSession,
  clearScanSession,
  BoundingBox
} from "../utils/scanSessionStore";

const QUICK_STAPLES = [
  "Thịt bò", "Thịt heo", "Thịt gà", "Trứng gà", "Cà chua",
  "Hành tây", "Đậu hũ", "Tôm tươi", "Nấm rơm", "Cà rốt", "Khoai tây", "Hành lá"
];

export function HomePage() {
  const navigate = useNavigate();

  // Hydrate initial state from persistent scan session
  const savedSession = getScanSession();

  // Mode: 'image' (YOLOv8 vision) or 'text' (manual input)
  const [inputMode, setInputMode] = useState<"image" | "text">(savedSession.inputMode || "image");

  // Image scan state
  const [imageFile, setImageFile] = useState<File | null>(savedSession.imageFile || null);
  const [uploadedImage, setUploadedImage] = useState<string | null>(savedSession.uploadedImage || null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isWebcamActive, setIsWebcamActive] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Text input state
  const [manualInput, setManualInput] = useState("");
  const [manualIngredients, setManualIngredients] = useState<string[]>(savedSession.manualIngredients || []);

  // User profile preferences (auto applied without annoying modals)
  const [userDiet, setUserDiet] = useState<string[]>([]);
  const [userAllergens, setUserAllergens] = useState<string[]>([]);

  // Results state
  const [showResults, setShowResults] = useState(savedSession.showResults || false);
  const [suggestedRecipes, setSuggestedRecipes] = useState<any[]>(savedSession.suggestedRecipes || []);
  const [detectedBoxes, setDetectedBoxes] = useState<BoundingBox[]>(savedSession.detectedBoxes || []);
  const [showBoxes, setShowBoxes] = useState<boolean>(true);
  const [minConfidence, setMinConfidence] = useState<number>(savedSession.minConfidence || 25);
  const [hoveredBoxIndex, setHoveredBoxIndex] = useState<number | null>(null);
  const [currentIngredients, setCurrentIngredients] = useState<string[]>(savedSession.currentIngredients || []);
  const [newIngredientInput, setNewIngredientInput] = useState("");
  const [isRegenerating, setIsRegenerating] = useState(false);
  const [favoritesSet, setFavoritesSet] = useState<Set<string>>(new Set());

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

    const favs = getFavorites();
    setFavoritesSet(new Set(favs.map((f) => f.name.toLowerCase())));
  }, []);

  // Reconstruct imageFile if hydrated from sessionStorage after tab switch/refresh
  useEffect(() => {
    if (uploadedImage && !imageFile) {
      fetch(uploadedImage)
        .then((res) => res.blob())
        .then((blob) => {
          const file = new File([blob], "restored-image.jpg", { type: blob.type || "image/jpeg" });
          setImageFile(file);
          updateScanSession({ imageFile: file });
        })
        .catch(() => {});
    }
  }, [uploadedImage, imageFile]);

  const handleToggleFavoriteCard = (recipe: any, e: React.MouseEvent) => {
    e.stopPropagation();
    toggleFavorite(recipe);
    const favs = getFavorites();
    setFavoritesSet(new Set(favs.map((f) => f.name.toLowerCase())));
  };

  const handleSwitchMode = (mode: "image" | "text") => {
    setInputMode(mode);
    updateScanSession({ inputMode: mode });
  };

  const handleSetMinConfidence = (val: number) => {
    setMinConfidence(val);
    updateScanSession({ minConfidence: val });
  };

  // Camera handlers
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
          updateScanSession({
            imageFile: file,
            uploadedImage: dataUrl,
            detectedBoxes: [],
            showResults: false,
            suggestedRecipes: [],
            currentIngredients: []
          });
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
    reader.onloadend = () => {
      const dataUrl = reader.result as string;
      setUploadedImage(dataUrl);
      updateScanSession({
        imageFile: file,
        uploadedImage: dataUrl,
        detectedBoxes: [],
        showResults: false,
        suggestedRecipes: [],
        currentIngredients: []
      });
    };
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

  // Run YOLOv8 image analysis
  const handleAnalyzeImage = async () => {
    if (!imageFile) return;

    if (!localStorage.getItem("access_token")) {
      navigate("/auth");
      return;
    }

    setIsProcessing(true);
    const requestData = { mealTime: "Trưa", dietModes: userDiet, allergens: userAllergens };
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

      setDetectedBoxes(boxes);
      setCurrentIngredients(rawIngredients);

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

      // Persist to scan session so switching tabs keeps everything intact
      updateScanSession({
        detectedBoxes: boxes,
        currentIngredients: rawIngredients,
        suggestedRecipes: mappedRecipes,
        showResults: true,
      });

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

  // Run text ingredients analysis
  const handleAnalyzeText = async () => {
    if (manualIngredients.length === 0) return;

    if (!localStorage.getItem("access_token")) {
      navigate("/auth");
      return;
    }

    setIsProcessing(true);
    try {
      const res = await api.post('/recipe/generate', {
        ingredients: manualIngredients,
        dietModes: userDiet,
        allergens: userAllergens,
      });

      setCurrentIngredients(manualIngredients);
      setDetectedBoxes([]);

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

      updateScanSession({
        currentIngredients: manualIngredients,
        detectedBoxes: [],
        suggestedRecipes: mappedRecipes,
        showResults: true,
        manualIngredients: manualIngredients,
      });

      setTimeout(() => {
        document.getElementById("results-section")?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 300);
    } catch (err) {
      console.error("Lỗi gợi ý món:", err);
    } finally {
      setIsProcessing(false);
    }
  };

  // Quick manual chips toggle
  const toggleQuickStaple = (item: string) => {
    const updated = manualIngredients.includes(item)
      ? manualIngredients.filter((i) => i !== item)
      : [...manualIngredients, item];
    setManualIngredients(updated);
    updateScanSession({ manualIngredients: updated });
  };

  const addManualItem = () => {
    const val = manualInput.trim();
    if (val && !manualIngredients.includes(val)) {
      const updated = [...manualIngredients, val];
      setManualIngredients(updated);
      updateScanSession({ manualIngredients: updated });
    }
    setManualInput("");
  };

  // Modify active ingredient chips in result
  const handleAddCustomIngredient = () => {
    const val = newIngredientInput.trim();
    if (!val) return;
    if (!currentIngredients.some((i) => i.toLowerCase() === val.toLowerCase())) {
      const updated = [...currentIngredients, val];
      setCurrentIngredients(updated);
      updateScanSession({ currentIngredients: updated });
    }
    setNewIngredientInput("");
  };

  const handleRemoveIngredient = (idx: number) => {
    const updated = currentIngredients.filter((_, i) => i !== idx);
    setCurrentIngredients(updated);
    updateScanSession({ currentIngredients: updated });
  };

  const handleRegenerateFromIngredients = async () => {
    if (currentIngredients.length === 0) return;
    setIsRegenerating(true);
    try {
      const res = await api.post('/recipe/generate', {
        ingredients: currentIngredients,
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
      updateScanSession({
        suggestedRecipes: mappedRecipes,
        showResults: true,
      });
    } catch (err) {
      console.error("Lỗi tạo lại công thức:", err);
    } finally {
      setIsRegenerating(false);
    }
  };

  const handleResetImage = () => {
    setUploadedImage(null);
    setImageFile(null);
    setDetectedBoxes([]);
    setShowResults(false);
    setSuggestedRecipes([]);
    setCurrentIngredients([]);
    clearScanSession();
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
            input_data: { dietModes: userDiet, allergens: userAllergens },
            detected_ingredients: currentIngredients,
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
    <AnimatedPage>
      <div className="min-h-screen bg-[#0B0E14] text-[#F1F5F9] font-sans pb-36">
        
        <div className="max-w-4xl mx-auto pt-10 px-6">
          
          {/* Header / Hero */}
          <div className="mb-10 text-center">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/25 text-amber-400 text-xs font-bold mb-4 shadow-sm shadow-amber-500/5">
              <Sparkles className="w-3.5 h-3.5" />
              <span>YOLOv8 Computer Vision • 65 Nhóm thực phẩm Việt</span>
            </div>

            <h1 className="text-3xl md:text-5xl font-black tracking-tight text-white mb-3 font-display">
              Nhận diện thực phẩm & Đề xuất món ngon
            </h1>
            <p className="text-sm text-zinc-400 max-w-xl mx-auto leading-relaxed">
              Tải lên ảnh nguyên liệu hoặc nhập danh sách bạn có. AI sẽ đối chiếu và gợi ý ngay các công thức chuẩn vị, phù hợp mục tiêu dinh dưỡng.
            </p>

            {/* Profile Preferences summary badge */}
            {(userDiet.length > 0 || userAllergens.length > 0) && (
              <div className="mt-4 inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#141824] border border-white/[0.08] text-xs text-zinc-300 shadow-sm">
                <SlidersHorizontal className="w-3.5 h-3.5 text-amber-400" />
                <span>
                  Đang ưu tiên:{" "}
                  <strong className="text-amber-400 font-semibold">
                    {[...userDiet, ...userAllergens.map((a) => `Kiêng ${a}`)].join(", ")}
                  </strong>
                </span>
                <Link to="/profile" className="text-amber-400 hover:text-amber-300 font-bold ml-1 hover:underline">
                  Thay đổi
                </Link>
              </div>
            )}
          </div>

          {/* Input Mode Segmented Control */}
          <div className="flex justify-center mb-8">
            <div className="p-1.5 bg-[#121620] border border-white/[0.08] rounded-2xl flex gap-1.5 shadow-lg">
              <button
                onClick={() => handleSwitchMode("image")}
                className={`px-5 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
                  inputMode === "image"
                    ? "bg-gradient-to-r from-amber-500 to-amber-600 text-black shadow-md shadow-amber-500/25"
                    : "text-zinc-400 hover:text-white"
                }`}
              >
                <Camera className="w-4 h-4" />
                <span>Quét từ hình ảnh (YOLOv8)</span>
              </button>
              <button
                onClick={() => handleSwitchMode("text")}
                className={`px-5 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
                  inputMode === "text"
                    ? "bg-gradient-to-r from-amber-500 to-amber-600 text-black shadow-md shadow-amber-500/25"
                    : "text-zinc-400 hover:text-white"
                }`}
              >
                <PenTool className="w-4 h-4" />
                <span>Nhập nguyên liệu thủ công</span>
              </button>
            </div>
          </div>

          {/* Main Input Studio Card */}
          <div className="bg-[#121620] rounded-3xl border border-white/[0.08] p-6 md:p-8 shadow-2xl backdrop-blur-xl">
            
            {/* TAB 1: IMAGE SCAN (YOLOv8) */}
            {inputMode === "image" && (
              <div className="space-y-6">
                <div
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  className={`relative min-h-[350px] rounded-2xl border-2 border-dashed flex flex-col items-center justify-center transition-all ${
                    isDragging
                      ? "border-amber-400 bg-amber-500/10 scale-[0.99]"
                      : "border-white/10 bg-[#0E121A]/70 hover:border-amber-500/30"
                  }`}
                >
                  {isProcessing && (
                    <div className="absolute inset-0 bg-[#0B0E14]/90 backdrop-blur-md rounded-2xl flex flex-col items-center justify-center z-50 p-6 text-center">
                      <div className="w-12 h-12 border-3 border-zinc-700 border-t-amber-400 rounded-full animate-spin mb-4" />
                      <p className="text-xs font-bold uppercase tracking-wider text-amber-400 animate-pulse">
                        Mô hình YOLOv8 đang phân tích nguyên liệu...
                      </p>
                      <p className="text-xs text-zinc-400 mt-1">
                        Đang nhận diện vị trí và kích hoạt thuật toán gợi ý thực đơn
                      </p>
                    </div>
                  )}

                  {isWebcamActive ? (
                    <div className="absolute inset-0 bg-black rounded-2xl overflow-hidden">
                      <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover scale-x-[-1]" />
                      <div className="absolute bottom-6 left-0 w-full flex justify-center gap-3 z-10">
                        <button
                          onClick={capturePhoto}
                          className="px-6 py-2.5 bg-amber-500 text-black rounded-full text-xs font-bold hover:scale-105 transition-transform shadow-lg shadow-amber-500/20"
                        >
                          Chụp ảnh ngay
                        </button>
                        <button
                          onClick={stopWebcam}
                          className="px-6 py-2.5 bg-black/70 text-white border border-white/20 rounded-full text-xs font-semibold backdrop-blur-md hover:bg-white/10 transition-colors"
                        >
                          Hủy bỏ
                        </button>
                      </div>
                    </div>
                  ) : uploadedImage ? (
                    <div className="relative w-full h-full p-4 flex flex-col items-center justify-center">
                      
                      {/* Image Preview with Bounding Box Overlay */}
                      <div className="relative inline-block max-w-full max-h-[350px] rounded-2xl overflow-visible shadow-2xl border border-white/10">
                        <img
                          src={uploadedImage}
                          alt="Uploaded Ingredients"
                          className="max-h-[350px] max-w-full w-auto h-auto object-contain rounded-2xl block"
                        />

                        {/* Bounding Box Layer */}
                        {showBoxes && detectedBoxes.length > 0 && (() => {
                          const visibleBoxes = detectedBoxes.filter((box) => box.confidence >= minConfidence);
                          return (
                            <div className="absolute inset-0 pointer-events-none">
                              {visibleBoxes.map((box, idx) => {
                                const isHovered = hoveredBoxIndex === idx;
                                return (
                                  <div
                                    key={idx}
                                    onMouseEnter={() => setHoveredBoxIndex(idx)}
                                    onMouseLeave={() => setHoveredBoxIndex(null)}
                                    className={`absolute pointer-events-auto rounded-lg transition-all cursor-pointer ${
                                      isHovered
                                        ? "border-2 border-amber-300 bg-amber-400/30 ring-2 ring-amber-400/50 scale-[1.01] z-30"
                                        : "border-2 border-amber-400 bg-amber-500/15 hover:border-amber-300 hover:bg-amber-400/25 z-10"
                                    }`}
                                    style={{
                                      left: `${box.rect.x}%`,
                                      top: `${box.rect.y}%`,
                                      width: `${box.rect.w}%`,
                                      height: `${box.rect.h}%`,
                                    }}
                                  >
                                    <div className="absolute -top-6 left-0 bg-amber-400 text-black font-extrabold text-[11px] px-2 py-0.5 rounded shadow whitespace-nowrap flex items-center gap-1 z-40">
                                      <span>{box.name}</span>
                                      <span className="text-[10px] opacity-80">{box.confidence}%</span>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          );
                        })()}
                      </div>

                      {/* Controls Bar Under Image */}
                      <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                        {detectedBoxes.length > 0 && (
                          <>
                            <button
                              onClick={() => setShowBoxes(!showBoxes)}
                              className={`px-4 py-2 rounded-xl text-xs font-semibold border flex items-center gap-1.5 transition-colors ${
                                showBoxes
                                  ? "bg-amber-500/15 border-amber-500/40 text-amber-300"
                                  : "bg-white/5 border-white/10 text-zinc-400 hover:text-white"
                              }`}
                            >
                              {showBoxes ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                              <span>{showBoxes ? "Hiện khung" : "Ẩn khung"}</span>
                              <span className="px-1.5 py-0.2 bg-white/10 rounded-full text-[10px] font-bold">
                                {detectedBoxes.filter((b) => b.confidence >= minConfidence).length}/{detectedBoxes.length}
                              </span>
                            </button>

                            {showBoxes && (
                              <div className="flex items-center gap-1 bg-[#141824] border border-white/10 rounded-xl px-3 py-1.5 text-xs">
                                <span className="text-[10px] text-zinc-400 mr-1.5 font-bold uppercase tracking-wider">
                                  Độ tin cậy:
                                </span>
                                {[25, 50, 75].map((val) => (
                                  <button
                                    key={val}
                                    onClick={() => handleSetMinConfidence(val)}
                                    className={`px-2 py-0.5 rounded-lg text-[10px] font-bold transition-all ${
                                      minConfidence === val
                                        ? "bg-amber-400 text-black shadow-sm"
                                        : "text-zinc-400 hover:text-white bg-white/5"
                                    }`}
                                  >
                                    ≥{val}%
                                  </button>
                                ))}
                              </div>
                            )}
                          </>
                        )}

                        <button
                          onClick={handleResetImage}
                          className="px-4 py-2 bg-white/10 hover:bg-white/20 border border-white/10 text-white rounded-xl font-semibold text-xs transition-colors flex items-center gap-1.5"
                        >
                          <X className="w-3.5 h-3.5" /> Đổi ảnh khác
                        </button>
                      </div>

                    </div>
                  ) : (
                    <div className="flex flex-col items-center text-center p-8">
                      <div
                        className={`w-16 h-16 rounded-2xl flex items-center justify-center mb-4 transition-colors ${
                          isDragging
                            ? "bg-amber-400 text-black"
                            : "bg-[#141824] border border-white/10 text-amber-400 shadow-md"
                        }`}
                      >
                        <ImagePlus className="w-7 h-7" />
                      </div>
                      
                      <h3 className="text-base font-bold text-white mb-1">
                        Kéo thả ảnh nguyên liệu hoặc món ăn vào đây
                      </h3>
                      <p className="text-xs text-zinc-400 mb-6 max-w-sm leading-relaxed">
                        Hỗ trợ định dạng JPG, PNG, WEBP (thịt, cá, rau củ quả, trứng...)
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
                          className="px-5 py-2.5 bg-amber-500 hover:bg-amber-400 text-black rounded-xl text-xs font-bold transition-colors shadow-md shadow-amber-500/20"
                        >
                          Tải ảnh từ máy
                        </button>
                        <button
                          onClick={startWebcam}
                          className="px-5 py-2.5 bg-[#141824] border border-white/10 text-white rounded-xl text-xs font-semibold hover:bg-white/10 transition-colors flex items-center gap-1.5"
                        >
                          <Camera className="w-3.5 h-3.5" /> Mở Camera
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Analyze Image Action Button */}
                <button
                  onClick={handleAnalyzeImage}
                  disabled={!imageFile || isProcessing}
                  className="w-full py-4 rounded-2xl bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 text-black text-xs font-black uppercase tracking-wider disabled:opacity-30 disabled:cursor-not-allowed hover:scale-[1.01] active:scale-[0.99] transition-all flex items-center justify-center gap-2 shadow-lg shadow-amber-500/25"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Phân tích nguyên liệu & Đề xuất món ăn</span>
                </button>
              </div>
            )}

            {/* TAB 2: MANUAL TEXT INPUT */}
            {inputMode === "text" && (
              <div className="space-y-6">
                {/* Text Input Row */}
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-zinc-400 block mb-2">
                    Nhập tên nguyên liệu bạn đang có:
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={manualInput}
                      onChange={(e) => setManualInput(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && addManualItem()}
                      placeholder="VD: Thịt bò, Cà chua, Hành tây..."
                      className="flex-1 bg-[#0E121A] border border-white/10 rounded-2xl px-4 py-3 text-xs text-white placeholder-zinc-500 focus:border-amber-400 outline-none transition-colors"
                    />
                    <button
                      onClick={addManualItem}
                      className="px-6 bg-white/10 hover:bg-amber-400 hover:text-black border border-white/10 text-white rounded-2xl text-xs font-bold transition-all"
                    >
                      + Thêm
                    </button>
                  </div>
                </div>

                {/* Quick Staples Click-to-add */}
                <div>
                  <span className="text-[11px] font-semibold text-zinc-500 uppercase tracking-wider block mb-2">
                    Chọn nhanh nguyên liệu phổ biến:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {QUICK_STAPLES.map((staple) => {
                      const active = manualIngredients.includes(staple);
                      return (
                        <button
                          key={staple}
                          onClick={() => toggleQuickStaple(staple)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-all ${
                            active
                              ? "bg-amber-500/15 border-amber-500/40 text-amber-300"
                              : "bg-white/5 border-white/5 text-zinc-400 hover:text-white hover:border-white/20"
                          }`}
                        >
                          {active ? `✓ ${staple}` : `+ ${staple}`}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Active Selected Ingredients */}
                <div>
                  <span className="text-[11px] font-semibold text-zinc-500 uppercase tracking-wider block mb-2">
                    Danh sách đã chọn ({manualIngredients.length}):
                  </span>
                  <div className="flex flex-wrap gap-2 min-h-[38px] p-3 rounded-2xl bg-[#0E121A] border border-white/5">
                    {manualIngredients.map((item) => (
                      <span
                        key={item}
                        className="px-3 py-1 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-semibold flex items-center gap-1.5"
                      >
                        {item}
                        <X
                          className="w-3.5 h-3.5 cursor-pointer hover:text-white"
                          onClick={() => {
                            const updated = manualIngredients.filter((i) => i !== item);
                            setManualIngredients(updated);
                            updateScanSession({ manualIngredients: updated });
                          }}
                        />
                      </span>
                    ))}
                    {manualIngredients.length === 0 && (
                      <span className="text-zinc-500 text-xs italic py-1">
                        Chưa có nguyên liệu nào. Hãy gõ hoặc bấm chọn nhanh ở trên!
                      </span>
                    )}
                  </div>
                </div>

                {/* Action Button */}
                <button
                  onClick={handleAnalyzeText}
                  disabled={manualIngredients.length === 0 || isProcessing}
                  className="w-full py-4 rounded-2xl bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 text-black text-xs font-black uppercase tracking-wider disabled:opacity-30 disabled:cursor-not-allowed hover:scale-[1.01] active:scale-[0.99] transition-all flex items-center justify-center gap-2 shadow-lg shadow-amber-500/25"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Gợi ý món ăn từ nguyên liệu này</span>
                </button>
              </div>
            )}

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
                
                {/* Active Ingredients Management Bar */}
                <div className="bg-[#121620] border border-white/[0.08] rounded-3xl p-6 md:p-8 shadow-xl">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6 pb-6 border-b border-white/5">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs font-bold uppercase tracking-widest text-amber-400">
                          Nguyên liệu đã xác nhận ({currentIngredients.length})
                        </span>
                      </div>
                      <h3 className="text-xl font-bold text-white font-display">
                        Danh sách nguyên liệu dùng để nấu
                      </h3>
                      <p className="text-xs text-zinc-400 mt-1">
                        Bấm dấu ✕ để loại bỏ nếu cần, hoặc thêm các gia vị có sẵn trong bếp.
                      </p>
                    </div>

                    <button
                      onClick={handleRegenerateFromIngredients}
                      disabled={isRegenerating || currentIngredients.length === 0}
                      className="px-5 py-2.5 rounded-full bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all disabled:opacity-40 disabled:cursor-not-allowed shadow-md shadow-amber-500/20 shrink-0"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isRegenerating ? "animate-spin" : ""}`} />
                      <span>{isRegenerating ? "Đang tạo lại..." : "Cập nhật công thức"}</span>
                    </button>
                  </div>

                  {/* Ingredient Chips */}
                  <div className="flex flex-wrap items-center gap-2 mb-5">
                    {currentIngredients.map((item, idx) => {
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
                              ? "bg-amber-500/10 border-amber-500/30 text-amber-300"
                              : "bg-white/5 border-white/10"
                          }`}
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                          <span>{item}</span>
                          <button
                            onClick={() => handleRemoveIngredient(idx)}
                            className="p-0.5 rounded-full text-zinc-500 hover:text-white transition-colors"
                            title={`Xóa ${item}`}
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </span>
                      );
                    })}

                    {currentIngredients.length === 0 && (
                      <span className="text-zinc-500 text-xs italic py-1">
                        Chưa có nguyên liệu nào. Hãy thêm vào bên dưới!
                      </span>
                    )}
                  </div>

                  {/* Add custom ingredient inline */}
                  <div className="flex gap-2 max-w-md">
                    <input
                      type="text"
                      value={newIngredientInput}
                      onChange={(e) => setNewIngredientInput(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleAddCustomIngredient()}
                      placeholder="+ Thêm nguyên liệu (vd: Hành lá, Tiêu, Tỏi...)"
                      className="flex-1 bg-[#0E121A] border border-white/10 rounded-xl px-3 py-2 text-xs text-white placeholder-zinc-500 focus:border-amber-400 outline-none transition-colors"
                    />
                    <button
                      onClick={handleAddCustomIngredient}
                      className="px-4 py-2 bg-white/10 hover:bg-white/20 border border-white/10 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" /> Thêm
                    </button>
                  </div>
                </div>

                {/* Suggested Recipes Grid */}
                <div>
                  <div className="flex items-center gap-2 mb-6">
                    <span className="text-xs font-bold uppercase tracking-widest text-amber-400">
                      Đề xuất công thức chuẩn vị ({suggestedRecipes.length} món)
                    </span>
                  </div>

                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {suggestedRecipes.map((recipe, idx) => (
                      <motion.div
                        key={recipe.id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: idx * 0.1 }}
                        className="rounded-3xl overflow-hidden bg-[#121620] border border-white/[0.08] hover:border-amber-500/40 flex flex-col justify-between transition-all duration-300 group shadow-xl hover:-translate-y-1.5"
                      >
                        <div>
                          {/* Card Image */}
                          <div className="relative h-48 overflow-hidden">
                            <img
                              src={recipe.image}
                              alt={recipe.name}
                              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-[#121620] via-transparent to-transparent opacity-90" />

                            <div className="absolute top-3 right-3 flex items-center gap-2">
                              <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#0B0E14]/80 backdrop-blur-md border border-white/10 text-white flex items-center gap-1">
                                <Clock className="w-3 h-3 text-amber-400" /> {recipe.cookTime}p
                              </span>
                              <button
                                type="button"
                                onClick={(e) => handleToggleFavoriteCard(recipe, e)}
                                className={`w-7 h-7 rounded-full backdrop-blur-md border flex items-center justify-center transition-all ${
                                  favoritesSet.has(recipe.name?.toLowerCase())
                                    ? "bg-rose-500/25 border-rose-500/50 text-rose-400 scale-105"
                                    : "bg-black/60 hover:bg-white/20 border-white/10 text-zinc-300 hover:text-white"
                                }`}
                                title={favoritesSet.has(recipe.name?.toLowerCase()) ? "Bỏ yêu thích" : "Lưu món yêu thích"}
                              >
                                <Heart
                                  className={`w-3.5 h-3.5 ${
                                    favoritesSet.has(recipe.name?.toLowerCase())
                                      ? "fill-rose-500 text-rose-500"
                                      : ""
                                  }`}
                                />
                              </button>
                            </div>
                          </div>

                          {/* Card Content */}
                          <div className="p-6">
                            <h3 className="text-lg font-bold text-white mb-1.5 group-hover:text-amber-400 transition-colors font-display">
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

                            <div className="flex items-center gap-3 text-xs text-zinc-400">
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
                            className="flex-1 py-3 rounded-2xl bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all shadow-md shadow-amber-500/15"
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
  );
}
