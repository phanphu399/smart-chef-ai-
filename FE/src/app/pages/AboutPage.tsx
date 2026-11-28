import { motion } from "framer-motion";
import { ReactLenis } from "lenis/react";
import {
  BrainCircuit,
  Code2,
  Database,
  ScanFace,
  Activity,
  Cpu,
  Layers,
  Sparkles,
  GitBranch,
  CheckCircle2,
  ExternalLink,
  ShieldCheck,
  Zap
} from "lucide-react";
import { AnimatedPage, staggerContainer, fadeInUp } from "../components/AnimatedPage";

export function AboutPage() {
  const yoloMetrics = [
    { label: "Số lượng nhãn phân loại (Classes)", value: "65 Nhóm" },
    { label: "Dữ liệu huấn luyện (Training Set)", value: "13,000+ Ảnh" },
    { label: "Độ chính xác trung bình (mAP@0.5)", value: "76.3%" },
    { label: "Thời gian suy luận (CPU Inference)", value: "~113 ms" },
  ];

  const techStack = [
    {
      category: "Computer Vision & AI",
      items: ["YOLOv8 Object Detection (PyTorch)", "Groq Cloud LLM (Candidate Cascade)", "PIL & NumPy Matrix Normalization"],
    },
    {
      category: "Backend Engine",
      items: ["Python 3.11 & FastAPI", "Dual-mode Async MongoDB + Local JSON Fallback", "JWT Stateless Authentication", "Pydantic Schema Validation"],
    },
    {
      category: "Frontend Client",
      items: ["React 19 & TypeScript", "Tailwind CSS & Framer Motion", "Lenis Smooth Scroll Engine", "Web Audio API Cooking Timer"],
    },
  ];

  return (
    <ReactLenis root>
      <AnimatedPage>
        <div className="min-h-screen bg-[#0B0E14] text-[#F1F5F9] pb-36 font-sans">
          <div className="max-w-6xl mx-auto px-6 pt-16">
            
            {/* Header */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center mb-16">
              <span className="text-xs font-bold uppercase tracking-widest text-amber-400 mb-2 block">
                Technical Architecture & Benchmarks
              </span>
              <h1 className="text-4xl md:text-6xl font-black tracking-tight mb-4 font-display text-white">
                SmartChef<span className="text-amber-400">AI</span>
              </h1>
              <p className="text-zinc-400 text-sm md:text-base max-w-3xl mx-auto font-medium leading-relaxed">
                Hệ thống nhận diện thị giác máy tính kết hợp mô hình ngôn ngữ lớn (LLM), giúp số hóa nguyên liệu thực phẩm trong gia đình và đề xuất thực đơn dinh dưỡng chuẩn xác.
              </p>
            </motion.div>

            {/* YOLOv8 Model Benchmark Card */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="bg-[#121620] border border-white/[0.08] rounded-3xl p-8 md:p-12 mb-12 shadow-2xl relative overflow-hidden"
            >
              <div className="absolute top-0 right-0 w-96 h-96 bg-amber-500/5 rounded-full blur-3xl pointer-events-none" />

              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10 pb-8 border-b border-white/[0.08]">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0 shadow-lg shadow-amber-500/10">
                    <Cpu className="w-7 h-7" />
                  </div>
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-amber-400">
                      Machine Learning Core
                    </span>
                    <h2 className="text-2xl md:text-3xl font-bold text-white mt-1 font-display">
                      Mô hình YOLOv8 Custom Weights
                    </h2>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 flex items-center gap-1.5">
                    <Activity className="w-3.5 h-3.5" /> Model Active: best.pt
                  </span>
                </div>
              </div>

              {/* Stats Grid */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                {yoloMetrics.map((m, idx) => (
                  <div key={idx} className="p-5 rounded-2xl bg-[#161B28] border border-white/5 flex flex-col justify-between">
                    <span className="text-xs font-semibold text-zinc-400 mb-2">{m.label}</span>
                    <span className="text-2xl md:text-3xl font-black text-amber-400 tracking-tight font-display">{m.value}</span>
                  </div>
                ))}
              </div>

              <p className="text-xs md:text-sm text-zinc-400 leading-relaxed">
                Mô hình được huấn luyện trực tiếp trên tập dữ liệu thực phẩm đặc thù gồm 65 nhóm nguyên liệu tươi sống và nông sản. Hệ thống tự động trích xuất tọa độ Bounding Box dưới dạng tỷ lệ chuẩn hóa (0 - 100%) giúp vẽ khung nhận diện mượt mà và co giãn tương thích trên mọi kích thước màn hình.
              </p>
            </motion.div>

            {/* Architecture Highlights */}
            <motion.div
              variants={staggerContainer}
              initial="initial"
              animate="animate"
              className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12"
            >
              {/* Box 1 */}
              <motion.div variants={fadeInUp} className="bg-[#121620] rounded-3xl p-8 border border-white/[0.08] flex flex-col justify-between shadow-xl">
                <div>
                  <div className="w-12 h-12 rounded-2xl bg-sky-500/10 border border-sky-500/20 flex items-center justify-center text-sky-400 mb-6">
                    <Sparkles className="w-6 h-6" />
                  </div>
                  <h3 className="text-xl font-bold text-white mb-2 font-display">Groq AI Multi-Model Cascade</h3>
                  <p className="text-xs text-zinc-400 leading-relaxed mb-6">
                    Hệ thống gọi API thông minh qua hàng đợi candidate model (`llama-3.3-70b`, `mixtral-8x7b`), tự động chuyển đổi nếu gặp hạn mức nhằm đảm bảo thời gian sinh thực đơn luôn dưới 2 giây.
                  </p>
                </div>
                <div className="pt-4 border-t border-white/5 flex items-center gap-2 text-xs font-semibold text-sky-400">
                  <CheckCircle2 className="w-4 h-4" /> 100% Uptime Resilience
                </div>
              </motion.div>

              {/* Box 2 */}
              <motion.div variants={fadeInUp} className="bg-[#121620] rounded-3xl p-8 border border-white/[0.08] flex flex-col justify-between shadow-xl">
                <div>
                  <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 mb-6">
                    <Database className="w-6 h-6" />
                  </div>
                  <h3 className="text-xl font-bold text-white mb-2 font-display">Zero-Dependency Local Fallback</h3>
                  <p className="text-xs text-zinc-400 leading-relaxed mb-6">
                    Bộ Adapter `LocalCollection` tự động phát hiện trạng thái MongoDB cục bộ. Khi MongoDB chưa bật, ứng dụng tự kích hoạt bộ lưu trữ JSON phi tập trung không gián đoạn, đảm bảo test và deploy ngay lập tức.
                  </p>
                </div>
                <div className="pt-4 border-t border-white/5 flex items-center gap-2 text-xs font-semibold text-amber-400">
                  <CheckCircle2 className="w-4 h-4" /> Zero-Crash Storage
                </div>
              </motion.div>

              {/* Box 3 */}
              <motion.div variants={fadeInUp} className="bg-[#121620] rounded-3xl p-8 border border-white/[0.08] flex flex-col justify-between shadow-xl">
                <div>
                  <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 mb-6">
                    <Layers className="w-6 h-6" />
                  </div>
                  <h3 className="text-xl font-bold text-white mb-2 font-display">Trải nghiệm Nấu ăn Tương tác</h3>
                  <p className="text-xs text-zinc-400 leading-relaxed mb-6">
                    Tích hợp Bounding Box overlay trực quan trên ảnh, bộ lọc độ tin cậy YOLOv8 thời gian thực, đồng hồ đếm ngược Web Audio và Checklist từng bước nấu ăn tiện lợi.
                  </p>
                </div>
                <div className="pt-4 border-t border-white/5 flex items-center gap-2 text-xs font-semibold text-emerald-400">
                  <CheckCircle2 className="w-4 h-4" /> Practical Kitchen Mode
                </div>
              </motion.div>
            </motion.div>

            {/* Tech Stack Breakdown */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-[#121620] border border-white/[0.08] rounded-3xl p-8 md:p-10 mb-12 shadow-xl"
            >
              <h3 className="text-lg font-bold text-white mb-6 uppercase tracking-wider text-xs text-zinc-400">
                Tech Stack Chi Tiết
              </h3>
              <div className="grid md:grid-cols-3 gap-6">
                {techStack.map((tech, i) => (
                  <div key={i} className="p-5 rounded-2xl bg-[#161B28] border border-white/5">
                    <h4 className="text-sm font-bold text-amber-400 mb-3 font-display">{tech.category}</h4>
                    <ul className="space-y-2">
                      {tech.items.map((item, j) => (
                        <li key={j} className="text-xs text-zinc-300 flex items-center gap-2">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-500/60" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </motion.div>

            {/* Author Profile */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-[#121620] border border-white/[0.08] rounded-3xl p-8 md:p-10 flex flex-col md:flex-row items-center justify-between gap-6 shadow-xl"
            >
              <div className="flex items-center gap-6">
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-amber-500 to-amber-300 text-black flex items-center justify-center font-black text-2xl shrink-0 shadow-lg shadow-amber-500/25 font-display">
                  PMP
                </div>
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-bold uppercase tracking-widest text-amber-400">
                      Author & Lead Developer
                    </span>
                  </div>
                  <h3 className="text-2xl font-bold text-white font-display">Phan Mỹ Phú</h3>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    Sinh viên Kỹ thuật Phần mềm (B2303843) • Trường CNTT&TT, Đại học Cần Thơ (CTU)
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 w-full md:w-auto">
                <a
                  href="https://github.com/phanphu399/smart-chef-ai-"
                  target="_blank"
                  rel="noreferrer"
                  className="px-6 py-3 rounded-full bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-colors shadow-md shadow-amber-500/20"
                >
                  <GitBranch className="w-4 h-4" /> GitHub Repository <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </motion.div>

          </div>
        </div>
      </AnimatedPage>
    </ReactLenis>
  );
}
