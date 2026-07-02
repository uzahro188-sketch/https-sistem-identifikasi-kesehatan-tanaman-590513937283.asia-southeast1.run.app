import React, { useState, useRef, useEffect } from "react";
import {
  Upload,
  Image as ImageIcon,
  Heart,
  AlertTriangle,
  History,
  Activity,
  Layers,
  Sparkles,
  Info,
  CheckCircle,
  TrendingUp,
  RotateCcw,
  Sliders,
  Droplet,
  Trash2,
  Calendar,
  X,
  FileText
} from "lucide-react";
import { Annotation, DiagnosticResult, HistoryItem, DIPMetrics, ProcessedStep } from "./types";
import {
  loadImage,
  getStandardCanvas,
  applyGrayscale,
  applyBlur,
  applySobel,
  applySegmentation,
  extractDIPMetrics
} from "./utils/imageProcessor";
import InteractiveAnnotation from "./components/InteractiveAnnotation";

// Realistic demonstration samples of plant leaves
const SAMPLE_LEAVES = [
  {
    id: "sample-tomato-blight",
    name: "Tomat (Bercak Kering)",
    url: "https://images.unsplash.com/photo-1592417817098-8f3d6eb19675?auto=format&fit=crop&q=80&w=600",
    status: "SAKIT",
    confidence: 95,
    plantName: "Tomat (Solanum lycopersicum)",
    diseaseName: "Bercak Kering (Early Blight)",
    symptoms: [
      "Bercak konsentris coklat kehitaman menyerupai cincin tahunan pohon",
      "Klorosis (menguning) di area sekitar lesi bercak daun",
      "Ujung daun mulai mengering dan melengkung ke atas"
    ],
    description: "Analisis citra mendeteksi patologi daun tomat yang sangat khas untuk infeksi Early Blight (Alternaria solani). Terlihat cincin-cincin nekrotik coklat konsentris dengan batas halo berwarna kuning terang di sekeliling bercak utama. Hal ini mengurangi efisiensi fotosintesis tanaman secara drastis.",
    recommendations: [
      "Segera pangkas daun bagian bawah yang terinfeksi dekat dengan tanah untuk menghentikan percikan spora.",
      "Lakukan penyiraman langsung ke pangkal tanah (drip irrigation), hindari membasahi dedaunan di sore hari.",
      "Semprotkan fungisida organik berbahan aktif tembaga hidroksida secara berkala setiap 7-10 hari.",
      "Pastikan sirkulasi udara optimal di sela-sela cabang dengan melakukan penjarangan daun pelindung."
    ],
    annotations: [
      { label: "Bercak Konsentris Alternaria", box_2d: [300, 320, 520, 550] as [number, number, number, number] },
      { label: "Halo Klorosis (Menguning)", box_2d: [150, 200, 750, 780] as [number, number, number, number] }
    ],
    metrics: {
      chlorophyllIndex: 32,
      affectedRatio: 42,
      averageR: 145,
      averageG: 130,
      averageB: 60,
      histogram: {
        r: [10, 20, 35, 60, 95, 110, 140, 160, 180, 150, 120, 80, 50, 30, 15, 5],
        g: [5, 15, 45, 80, 105, 125, 110, 95, 80, 70, 60, 50, 40, 20, 10, 2],
        b: [2, 10, 25, 40, 50, 55, 48, 40, 35, 30, 25, 20, 15, 10, 5, 1]
      }
    }
  },
  {
    id: "sample-mango-healthy",
    name: "Mangga (Daun Sehat)",
    url: "https://images.unsplash.com/photo-1611080626919-7cf5a9dbab5b?auto=format&fit=crop&q=80&w=600",
    status: "SEHAT",
    confidence: 98,
    plantName: "Mangga (Mangifera indica)",
    diseaseName: "N/A",
    symptoms: [
      "Distribusi pigmen hijau (klorofil) merata di seluruh permukaan lamina daun",
      "Kutikula daun utuh tanpa bercak patogen atau bekas gigitan serangga",
      "Tulang daun (vena) kokoh dan berwarna hijau segar terang"
    ],
    description: "Tanaman dikategorikan sangat SEHAT. Distribusi warna hijau gelap (kandungan klorofil tinggi) terlihat homogen di seluruh spesimen tanpa adanya klorosis interveinal atau bercak nekrotik. Lapisan lilin epidermis atas memantulkan cahaya dengan normal menandakan hidrasi seluler yang prima.",
    recommendations: [
      "Pertahankan jadwal penyiraman rutin saat tanah sedalam 3-5 cm mulai terasa kering.",
      "Berikan pupuk organik NPK berimbang (misal 15-15-15) setiap 2-3 bulan sekali untuk mendukung vegetasi.",
      "Lakukan inspeksi visual mingguan pada permukaan bawah daun untuk mengantisipasi kehadiran kutu perisai.",
      "Pastikan tanaman mendapatkan pencahayaan sinar matahari langsung minimal 6 jam sehari."
    ],
    annotations: [
      { label: "Klorofil Homogen Sehat", box_2d: [100, 100, 900, 900] as [number, number, number, number] }
    ],
    metrics: {
      chlorophyllIndex: 78,
      affectedRatio: 0,
      averageR: 45,
      averageG: 125,
      averageB: 50,
      histogram: {
        r: [2, 8, 15, 25, 30, 28, 20, 15, 10, 5, 2, 1, 0, 0, 0, 0],
        g: [5, 12, 30, 65, 95, 130, 160, 145, 115, 85, 55, 30, 15, 5, 2, 0],
        b: [1, 5, 12, 22, 28, 32, 25, 18, 12, 8, 4, 2, 1, 0, 0, 0]
      }
    }
  },
  {
    id: "sample-chili-anthracrose",
    name: "Cabai (Antraknosa)",
    url: "https://images.unsplash.com/photo-1592417817098-8f3d6eb19675?auto=format&fit=crop&q=80&w=600&chili", // fallback styled leaf representation
    status: "SAKIT",
    confidence: 92,
    plantName: "Cabai Rawit (Capsicum frutescens)",
    diseaseName: "Patek / Antraknosa (Colletotrichum)",
    symptoms: [
      "Bercak memanjang atau melingkar basah kehitaman",
      "Adanya aservulus (titik-titik spora hitam) di tengah lesi",
      "Pinggiran bercak mengering berwarna kuning kecoklatan"
    ],
    description: "Spesimen menunjukkan infeksi jamur Colletotrichum acutatum yang parah. Kerusakan klorofil terlokalisasi di sekitar lesi bercak basah, memicu degradasi dinding sel tanaman secara bertahap sehingga menimbulkan bintik nekrotik berlubang.",
    recommendations: [
      "Pangkas dan bakar buah atau daun cabai yang terserang patek, jangan buang ke tumpukan kompos.",
      "Gunakan air rebusan daun sirih merah atau jahe sebagai fungisida nabati preventif.",
      "Kendalikan hama pembawa spora (seperti thrips dan kutu daun) menggunakan pestisida nabati nimba.",
      "Kurangi frekuensi penyiraman lewat atas (overhead watering) yang dapat mencuci spora ke bagian bawah."
    ],
    annotations: [
      { label: "Lesi Nekrotik Basah", box_2d: [400, 350, 600, 650] as [number, number, number, number] },
      { label: "Margin Klorotik Kekuningan", box_2d: [350, 300, 650, 700] as [number, number, number, number] }
    ],
    metrics: {
      chlorophyllIndex: 44,
      affectedRatio: 28,
      averageR: 120,
      averageG: 110,
      averageB: 55,
      histogram: {
        r: [8, 18, 30, 50, 70, 95, 115, 130, 125, 100, 80, 55, 35, 20, 10, 3],
        g: [4, 12, 35, 70, 90, 110, 115, 105, 95, 80, 65, 50, 35, 18, 8, 1],
        b: [2, 8, 20, 35, 42, 48, 45, 40, 35, 30, 24, 18, 12, 8, 4, 1]
      }
    }
  }
];

export default function App() {
  const [selectedImages, setSelectedImages] = useState<string[]>([]);
  const [activeImageIndex, setActiveImageIndex] = useState<number>(0);
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState<DiagnosticResult | null>(null);
  const [sobelThreshold, setSobelThreshold] = useState<number>(40);

  // Digital Image Processing (DIP) Pipeline visual steps
  const [processedSteps, setProcessedSteps] = useState<ProcessedStep[]>([]);
  const [selectedDIPStep, setSelectedDIPStep] = useState<string | null>(null);
  const [dipMetrics, setDipMetrics] = useState<DIPMetrics | null>(null);

  // History system
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);

  // References to canvases
  const sourceImageRef = useRef<HTMLImageElement | null>(null);

  // Load initial history from localStorage
  useEffect(() => {
    try {
      const stored = localStorage.getItem("sehat_tanaman_history");
      if (stored) {
        setHistory(JSON.parse(stored));
      }
    } catch (e) {
      console.error("Gagal memuat riwayat", e);
    }
  }, []);

  // Update history in localStorage
  const saveToHistory = (newItem: HistoryItem) => {
    const updated = [newItem, ...history].slice(0, 20); // Keep last 20 scans
    setHistory(updated);
    try {
      localStorage.setItem("sehat_tanaman_history", JSON.stringify(updated));
    } catch (e) {
      console.error("Gagal menyimpan riwayat", e);
    }
  };

  const clearHistory = () => {
    setHistory([]);
    try {
      localStorage.removeItem("sehat_tanaman_history");
    } catch (e) {}
  };

  // Run the full client-side DIP preview calculations
  const runDIPPipeline = async (imgSrc: string) => {
    try {
      const img = await loadImage(imgSrc);
      const standardCanvas = getStandardCanvas(img);

      // Extract metrics
      const metrics = extractDIPMetrics(standardCanvas);
      setDipMetrics(metrics);

      // Perform DIP operations to display visually to the user
      const grayscaleData = applyGrayscale(standardCanvas);
      const blurData = applyBlur(standardCanvas);
      const sobelData = applySobel(standardCanvas, sobelThreshold);
      const segData = applySegmentation(standardCanvas);

      setProcessedSteps([
        {
          id: "original",
          title: "1. Citra Asli",
          description: "Resolusi distandarisasi dan warna dinormalisasi.",
          dataUrl: imgSrc
        },
        {
          id: "grayscale",
          title: "2. Grayscale (Luminansi)",
          description: "Y = 0.299R + 0.587G + 0.114B. Menghilangkan informasi saturasi.",
          dataUrl: grayscaleData
        },
        {
          id: "blur",
          title: "3. Box Filter (Reduksi Noise)",
          description: "Konvolusi matriks 3x3 untuk memuluskan bintik spekel acak.",
          dataUrl: blurData
        },
        {
          id: "sobel",
          title: "4. Deteksi Tepi Sobel",
          description: "Mendeteksi tepi bercak & tulang daun berbasis kecuraman gradien.",
          dataUrl: sobelData
        },
        {
          id: "segmentation",
          title: "5. Segmentasi Klorofil",
          description: "Memisahkan pigmen sehat (hijau) dengan pigmen klorotik (kuning/coklat).",
          dataUrl: segData
        }
      ]);

      if (!selectedDIPStep) {
        setSelectedDIPStep("original");
      }
    } catch (err) {
      console.error("Gagal menjalankan DIP pipeline di browser:", err);
    }
  };

  // Trigger pipeline rerun when sobel slider moves
  useEffect(() => {
    if (selectedImages[activeImageIndex]) {
      runDIPPipeline(selectedImages[activeImageIndex]);
    }
  }, [sobelThreshold]);

  // Handle uploaded files
  const handleFiles = (files: FileList) => {
    setErrorText(null);
    const validFiles: string[] = [];
    
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      if (file.type.startsWith("image/")) {
        const reader = new FileReader();
        reader.onload = (e) => {
          if (e.target?.result && typeof e.target.result === "string") {
            const resultUrl = e.target.result;
            setSelectedImages((prev) => {
              const updated = [...prev, resultUrl].slice(0, 3); // max 3 angles
              return updated;
            });
            // If first file, run pipeline immediately
            if (validFiles.length === 0) {
              runDIPPipeline(resultUrl);
            }
          }
        };
        reader.readAsDataURL(file);
        validFiles.push(file.name);
      }
    }
  };

  const triggerFileInput = () => {
    const fileInput = document.createElement("input");
    fileInput.type = "file";
    fileInput.accept = "image/*";
    fileInput.multiple = true;
    fileInput.onchange = (e) => {
      const files = (e.target as HTMLInputElement).files;
      if (files) handleFiles(files);
    };
    fileInput.click();
  };

  // Perform full AI analysis
  const analyzePlantImage = async () => {
    const currentImg = selectedImages[activeImageIndex];
    if (!currentImg) return;

    setAnalyzing(true);
    setErrorText(null);

    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: currentImg })
      });

      if (!response.ok) {
        throw new Error("Respon server bermasalah");
      }

      const data: DiagnosticResult = await response.json();
      setResult(data);

      // Attach browser-derived metrics to history item
      let localMetrics: any = null;
      try {
        const img = await loadImage(currentImg);
        const standardCanvas = getStandardCanvas(img);
        localMetrics = extractDIPMetrics(standardCanvas);
      } catch (me) {}

      // Save to history
      const historyItem: HistoryItem = {
        id: "hist-" + Date.now(),
        date: new Date().toLocaleString("id-ID", {
          day: "numeric",
          month: "short",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit"
        }),
        image: currentImg,
        result: data,
        dipMetrics: localMetrics || undefined
      };
      saveToHistory(historyItem);

    } catch (err: any) {
      console.error(err);
      setErrorText("Koneksi gagal atau limit API tercapai. Klik salah satu sampel daun di bawah untuk melihat mode simulasi diagnostik.");
    } finally {
      setAnalyzing(false);
    }
  };

  // Load a sample plant leaf directly for demonstration
  const loadSampleLeaf = (sample: typeof SAMPLE_LEAVES[0]) => {
    setErrorText(null);
    setSelectedImages([sample.url]);
    setActiveImageIndex(0);
    setResult({
      status: sample.status as "SEHAT" | "SAKIT",
      confidence: sample.confidence,
      plantName: sample.plantName,
      diseaseName: sample.diseaseName,
      symptoms: sample.symptoms,
      description: sample.description,
      recommendations: sample.recommendations,
      annotations: sample.annotations
    });
    setDipMetrics(sample.metrics);

    // Also build the DIP visual step images for this sample
    runDIPPipeline(sample.url);
  };

  const removeImage = (indexToRemove: number) => {
    const updated = selectedImages.filter((_, idx) => idx !== indexToRemove);
    setSelectedImages(updated);
    if (activeImageIndex >= updated.length) {
      setActiveImageIndex(Math.max(0, updated.length - 1));
    }
    if (updated.length === 0) {
      setResult(null);
      setProcessedSteps([]);
      setDipMetrics(null);
    } else {
      runDIPPipeline(updated[Math.max(0, activeImageIndex - 1)]);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans flex flex-col antialiased">
      {/* Top Professional Navbar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-xs" id="navbar">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-emerald-600 p-2 rounded-xl text-white shadow-md shadow-emerald-200 flex items-center justify-center">
              <Activity className="h-5 w-5 animate-pulse" />
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-bold text-slate-900 leading-tight">PhytoSkan Lab</h1>
              <p className="text-[10px] sm:text-xs text-slate-500 font-mono">DIGITAL IMAGE PROCESSING & AGRI-DIAGNOSTICS</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowHistoryModal(true)}
              className="flex items-center gap-2 px-3.5 py-1.5 rounded-lg border border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-xs sm:text-sm font-medium transition"
              id="history-btn"
            >
              <History className="h-4 w-4 text-slate-600" />
              <span className="hidden sm:inline">Riwayat Pemindaian</span>
              {history.length > 0 && (
                <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                  {history.length}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col gap-6">
        
        {/* Banner Edukasi & Sample Leaves */}
        <section className="bg-gradient-to-r from-emerald-900 via-emerald-800 to-teal-900 rounded-2xl p-6 text-white shadow-xl relative overflow-hidden" id="intro-banner">
          <div className="absolute inset-0 bg-[linear-gradient(to_right,#10b981_1px,transparent_1px),linear-gradient(to_bottom,#10b981_1px,transparent_1px)] bg-[size:32px_32px] opacity-10"></div>
          <div className="relative z-10 flex flex-col md:flex-row gap-6 md:items-center justify-between">
            <div className="max-w-2xl">
              <span className="bg-emerald-700/80 backdrop-blur-xs text-emerald-200 text-xs font-mono font-bold px-2.5 py-1 rounded-full border border-emerald-500/30 inline-flex items-center gap-1.5 mb-3">
                <Sparkles className="h-3 w-3" /> Pengolahan Citra Digital Heuristik
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                Identifikasi Kesehatan Daun Tanaman Seketika
              </h2>
              <p className="mt-2 text-sm sm:text-base text-emerald-100/90 leading-relaxed">
                Platform ini mengekstrak indeks klorofil kualitatif, koefisien infeksi lesi, serta distribusi warna (RGB Histogram) daun dikombinasikan dengan kecerdasan buatan untuk merumuskan status diagnosis penyakit tanaman.
              </p>
            </div>

            {/* Quick Demo Selector */}
            <div className="bg-white/10 backdrop-blur-md border border-white/10 p-4 rounded-xl flex flex-col gap-2.5 min-w-[280px]">
              <span className="text-[11px] font-bold text-emerald-200 uppercase tracking-wider block">Mulai Cepat dengan Sampel Daun:</span>
              <div className="grid grid-cols-3 gap-2">
                {SAMPLE_LEAVES.map((sample) => (
                  <button
                    key={sample.id}
                    onClick={() => loadSampleLeaf(sample)}
                    className="flex flex-col items-center gap-1 text-center group transition focus:outline-hidden"
                  >
                    <div className="relative h-12 w-full rounded-md overflow-hidden border border-white/20 group-hover:border-white/60 transition">
                      <img src={sample.url} alt={sample.name} className="h-full w-full object-cover" />
                      <div className={`absolute bottom-0 inset-x-0 text-[8px] py-0.5 font-bold ${
                        sample.status === "SEHAT" ? "bg-emerald-600/90 text-white" : "bg-rose-600/90 text-white"
                      }`}>
                        {sample.status}
                      </div>
                    </div>
                    <span className="text-[9px] text-emerald-100 truncate w-full font-medium leading-none">
                      {sample.name.split(" ")[0]}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Workspace Layout Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Left Column (Upload & DIP Pipeline Analysis) */}
          <div className="lg:col-span-5 flex flex-col gap-6">
            
            {/* 1. Upload Section Card */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col gap-4" id="upload-panel">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <div className="h-8 w-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold text-xs">
                    01
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-800">Unggah Spesimen Daun</h3>
                    <p className="text-[11px] text-slate-500 leading-none">Unggah foto dari sudut dekat (close-up)</p>
                  </div>
                </div>
                {selectedImages.length > 0 && (
                  <button
                    onClick={() => {
                      setSelectedImages([]);
                      setActiveImageIndex(0);
                      setResult(null);
                      setProcessedSteps([]);
                      setDipMetrics(null);
                    }}
                    className="text-xs text-rose-600 hover:text-rose-700 font-semibold flex items-center gap-1.5 transition"
                  >
                    <RotateCcw className="h-3 w-3" /> Atur Ulang
                  </button>
                )}
              </div>

              {/* Drag & Drop Area */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragOver(true);
                }}
                onDragLeave={() => setIsDragOver(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragOver(false);
                  if (e.dataTransfer.files) handleFiles(e.dataTransfer.files);
                }}
                onClick={triggerFileInput}
                className={`border-2 border-dashed rounded-xl p-6 flex flex-col items-center justify-center text-center cursor-pointer transition ${
                  isDragOver
                    ? "border-emerald-500 bg-emerald-50/50"
                    : "border-slate-200 hover:border-emerald-400 hover:bg-slate-50/50"
                }`}
                id="dropzone"
              >
                <div className="h-12 w-12 rounded-full bg-slate-50 flex items-center justify-center border border-slate-200 text-slate-500 mb-3 shadow-xs">
                  <Upload className="h-5 w-5" />
                </div>
                <p className="text-xs font-bold text-slate-700">Tarik & Lepas gambar di sini, atau cari file</p>
                <p className="text-[10px] text-slate-400 mt-1">Mendukung format PNG, JPG, JPEG (Max 3 sudut foto)</p>
              </div>

              {/* Angle Viewers (If multiple images are uploaded) */}
              {selectedImages.length > 0 && (
                <div className="flex flex-col gap-2">
                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Spesimen Sudut Pengambilan Gambar:</span>
                  <div className="flex gap-2">
                    {selectedImages.map((img, idx) => (
                      <div
                        key={idx}
                        className={`relative h-16 w-20 rounded-lg border overflow-hidden cursor-pointer transition ${
                          activeImageIndex === idx
                            ? "border-emerald-600 ring-2 ring-emerald-500/20"
                            : "border-slate-200 opacity-70 hover:opacity-100"
                        }`}
                        onClick={() => {
                          setActiveImageIndex(idx);
                          runDIPPipeline(img);
                        }}
                      >
                        <img src={img} alt={`Angle ${idx + 1}`} className="h-full w-full object-cover" />
                        <span className="absolute bottom-1 right-1 bg-black/60 text-white text-[8px] px-1 rounded font-mono">
                          Angle {idx + 1}
                        </span>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            removeImage(idx);
                          }}
                          className="absolute top-1 right-1 h-4 w-4 rounded-full bg-rose-600/90 text-white flex items-center justify-center hover:bg-rose-700 transition"
                        >
                          <Trash2 className="h-2 w-2" />
                        </button>
                      </div>
                    ))}
                    {selectedImages.length < 3 && (
                      <button
                        onClick={triggerFileInput}
                        className="h-16 w-20 rounded-lg border border-dashed border-slate-200 flex flex-col items-center justify-center hover:border-emerald-500 hover:bg-slate-50 transition text-slate-400"
                      >
                        <Upload className="h-4 w-4" />
                        <span className="text-[8px] mt-1">Tambah</span>
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Action Button */}
              {selectedImages.length > 0 && (
                <button
                  onClick={analyzePlantImage}
                  disabled={analyzing}
                  className={`w-full py-2.5 px-4 rounded-xl font-bold text-xs flex items-center justify-center gap-2 shadow-md transition ${
                    analyzing
                      ? "bg-slate-100 text-slate-400 cursor-not-allowed"
                      : "bg-emerald-600 text-white hover:bg-emerald-700 shadow-emerald-200"
                  }`}
                  id="analyze-btn"
                >
                  {analyzing ? (
                    <>
                      <div className="animate-spin h-3.5 w-3.5 border-2 border-slate-400 border-t-transparent rounded-full"></div>
                      Menganalisis Pigmentasi & Struktur Daun...
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4" />
                      Mulai Analisis Diagnostik AI
                    </>
                  )}
                </button>
              )}

              {errorText && (
                <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-amber-800 text-xs flex gap-2">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
                  <div>
                    <span className="font-bold">Info: </span>{errorText}
                  </div>
                </div>
              )}
            </div>

            {/* 2. DIP Interactive Step Laboratory */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col gap-4" id="dip-panel">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                <div className="h-8 w-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold text-xs">
                  02
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-800">Laboratorium Citra Digital</h3>
                  <p className="text-[11px] text-slate-500 leading-none">Eksplorasi langkah demi langkah preprocessing piksel</p>
                </div>
              </div>

              {processedSteps.length === 0 ? (
                <div className="py-8 text-center text-slate-400 text-xs flex flex-col items-center gap-2">
                  <Layers className="h-8 w-8 text-slate-300" />
                  Unggah foto daun atau pilih sampel tanaman di atas untuk memuat visualisasi alur pengolahan citra digital.
                </div>
              ) : (
                <div className="flex flex-col gap-4">
                  
                  {/* Step Buttons */}
                  <div className="flex overflow-x-auto pb-1 gap-1.5 scrollbar-thin">
                    {processedSteps.map((step) => (
                      <button
                        key={step.id}
                        onClick={() => setSelectedDIPStep(step.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition ${
                          selectedDIPStep === step.id
                            ? "bg-slate-900 text-white shadow-xs"
                            : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                        }`}
                      >
                        {step.title.split(".")[1]}
                      </button>
                    ))}
                  </div>

                  {/* Selected Step Preview Canvas */}
                  {processedSteps.find(s => s.id === selectedDIPStep) && (
                    <div className="flex flex-col gap-2 bg-slate-50 p-3 rounded-xl border border-slate-100">
                      <div className="relative aspect-video max-h-[220px] rounded-lg overflow-hidden border border-slate-200 bg-slate-950 flex items-center justify-center">
                        <img
                          src={processedSteps.find(s => s.id === selectedDIPStep)?.dataUrl}
                          alt="Preprocessed step output"
                          className="h-full max-w-full object-contain"
                          referrerPolicy="no-referrer"
                        />
                        <span className="absolute top-2 left-2 bg-slate-900/90 backdrop-blur-xs text-[10px] font-bold text-emerald-400 px-2 py-0.5 rounded border border-slate-700 font-mono">
                          DIP OUT: {selectedDIPStep?.toUpperCase()}
                        </span>
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-slate-800">
                          {processedSteps.find(s => s.id === selectedDIPStep)?.title}
                        </h4>
                        <p className="text-[11px] text-slate-500 leading-relaxed">
                          {processedSteps.find(s => s.id === selectedDIPStep)?.description}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Interaktif Sobel Threshold Control */}
                  {selectedDIPStep === "sobel" && (
                    <div className="bg-slate-50 p-3 rounded-lg border border-slate-100 flex flex-col gap-2">
                      <div className="flex justify-between items-center text-xs">
                        <span className="font-bold text-slate-700 flex items-center gap-1">
                          <Sliders className="h-3 w-3 text-slate-500" /> Sensitivitas Gradien Sobel
                        </span>
                        <span className="bg-emerald-100 text-emerald-800 font-mono px-1.5 py-0.5 rounded text-[10px] font-bold">
                          {sobelThreshold}
                        </span>
                      </div>
                      <input
                        type="range"
                        min="10"
                        max="100"
                        value={sobelThreshold}
                        onChange={(e) => setSobelThreshold(Number(e.target.value))}
                        className="w-full accent-emerald-600 cursor-pointer h-1.5 bg-slate-200 rounded-lg appearance-none"
                      />
                      <span className="text-[9px] text-slate-400">
                        Geser untuk menyesuaikan penangkapan tepi/kontur lesi daun yang lebih tebal atau halus.
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Right Column (Core Diagnostic & AI Results) */}
          <div className="lg:col-span-7 flex flex-col gap-6">
            
            {!result ? (
              /* Waiting Screen */
              <div className="bg-white rounded-2xl border border-slate-200 p-8 flex flex-col items-center justify-center text-center py-20 min-h-[400px] shadow-xs">
                <div className="h-16 w-16 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mb-4 border border-emerald-100 animate-bounce">
                  <ImageIcon className="h-8 w-8" />
                </div>
                <h3 className="text-lg font-bold text-slate-800">Menunggu Input Spesimen</h3>
                <p className="text-xs text-slate-500 max-w-sm mt-1 leading-relaxed">
                  Unggah foto daun atau pilih salah satu sampel daun di panel atas untuk melihat hasil diagnosis kesehatan tanaman secara interaktif.
                </p>
                
                {/* Visual Roadmap Info */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 w-full max-w-lg mt-8 border-t border-slate-100 pt-8 text-left">
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                    <span className="text-xs font-bold text-slate-700 block">1. Color Space Check</span>
                    <span className="text-[10px] text-slate-400 mt-0.5 block leading-tight">Konversi RGB ke representasi Grayscale & Biner.</span>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                    <span className="text-xs font-bold text-slate-700 block">2. Feature Scan</span>
                    <span className="text-[10px] text-slate-400 mt-0.5 block leading-tight">Penghitungan index klorofil & rasio lesi.</span>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                    <span className="text-xs font-bold text-slate-700 block">3. AI Classify</span>
                    <span className="text-[10px] text-slate-400 mt-0.5 block leading-tight">Klasifikasi penyakit & anotasi bounding box daun.</span>
                  </div>
                </div>
              </div>
            ) : (
              /* Main Results Dashboard Panel */
              <div className="flex flex-col gap-6">
                
                {/* Status Header Badge Card */}
                <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col sm:flex-row gap-5 items-center justify-between" id="diagnostic-header">
                  <div className="flex items-center gap-4 w-full sm:w-auto">
                    {/* Visual Circle of Health Status */}
                    <div className="relative flex-shrink-0">
                      <svg className="w-16 h-16 transform -rotate-95">
                        <circle
                          cx="32"
                          cy="32"
                          r="28"
                          stroke="#e2e8f0"
                          strokeWidth="5"
                          fill="transparent"
                        />
                        <circle
                          cx="32"
                          cy="32"
                          r="28"
                          stroke={result.status === "SEHAT" ? "#10b981" : "#ef4444"}
                          strokeWidth="5"
                          fill="transparent"
                          strokeDasharray={175}
                          strokeDashoffset={175 - (175 * result.confidence) / 100}
                          strokeLinecap="round"
                          className="transition-all duration-1000"
                        />
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center font-mono text-[11px] font-bold leading-none">
                        <span className="text-[10px] text-slate-400 font-sans">Conf.</span>
                        <span className="text-slate-800 text-xs mt-0.5">{result.confidence}%</span>
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center gap-2">
                        <span className={`text-xs font-extrabold uppercase px-2.5 py-0.5 rounded-full ${
                          result.status === "SEHAT" 
                            ? "bg-emerald-100 text-emerald-800 border border-emerald-200" 
                            : "bg-rose-100 text-rose-800 border border-rose-200"
                        }`}>
                          {result.status}
                        </span>
                        {result.diseaseName !== "N/A" && (
                          <span className="text-[11px] font-bold text-rose-600 uppercase">
                            {result.diseaseName.split(" ")[0]}
                          </span>
                        )}
                      </div>
                      <h2 className="text-lg font-extrabold text-slate-900 mt-1">
                        {result.plantName}
                      </h2>
                      {result.diseaseName !== "N/A" && (
                        <p className="text-xs text-slate-500 font-mono mt-0.5">
                          Penyakit: {result.diseaseName}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="w-full sm:w-auto text-left sm:text-right border-t sm:border-t-0 border-slate-100 pt-3 sm:pt-0">
                    <span className="text-[10px] text-slate-400 font-mono block">DIAGNOSIS TIME</span>
                    <span className="text-xs font-bold text-slate-800 font-mono block">
                      {new Date().toLocaleString("id-ID", { hour: "2-digit", minute: "2-digit" })} WIB
                    </span>
                  </div>
                </div>

                {/* Interactive Leaf Annotator Panel */}
                <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col gap-4" id="annotator-card">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
                        <Layers className="h-4 w-4 text-emerald-600" /> Visualisasi & Lokalisasi Gejala
                      </h3>
                      <p className="text-[11px] text-slate-500">Arahkan kursor pada kotak putus-putus untuk menyorot detail lesi</p>
                    </div>
                  </div>

                  <InteractiveAnnotation
                    imageUrl={selectedImages[activeImageIndex] || SAMPLE_LEAVES[0].url}
                    annotations={result.annotations}
                    status={result.status}
                  />
                </div>

                {/* AI Doctor Textual Analysis & Diagnostic Explanation */}
                <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col gap-4" id="analysis-text-card">
                  <h3 className="text-sm font-bold text-slate-800 flex items-center gap-1.5 border-b border-slate-100 pb-2">
                    <Sparkles className="h-4 w-4 text-purple-600 animate-pulse" /> Ulasan Diagnostik AI
                  </h3>
                  
                  <div>
                    <p className="text-xs text-slate-600 leading-relaxed font-sans">
                      {result.description}
                    </p>
                  </div>

                  {/* Identified Ciri-ciri / Gejala */}
                  {result.symptoms.length > 0 && (
                    <div className="bg-slate-50 rounded-xl p-4 border border-slate-100 flex flex-col gap-2.5">
                      <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Ciri Visual Spesifik yang Terdeteksi:</span>
                      <ul className="flex flex-col gap-2">
                        {result.symptoms.map((symptom, idx) => (
                          <li key={idx} className="flex gap-2 text-xs text-slate-700 items-start">
                            <span className="h-4 w-4 rounded-full bg-slate-200 text-slate-700 text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                              {idx + 1}
                            </span>
                            <span>{symptom}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                {/* DIP Feature Extraction Metrics Grid (Chlorophyll, Lesion area, Histogram) */}
                {dipMetrics && (
                  <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col gap-4" id="metrics-card">
                    <h3 className="text-sm font-bold text-slate-800 flex items-center gap-1.5 border-b border-slate-100 pb-2">
                      <Activity className="h-4 w-4 text-emerald-600" /> Hasil Ekstraksi Fitur Fisik Daun (DIP Metrics)
                    </h3>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {/* Chlorophyll estimation meter */}
                      <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 flex flex-col gap-2">
                        <div className="flex justify-between items-center text-xs">
                          <span className="font-bold text-slate-600 flex items-center gap-1">
                            <Droplet className="h-3.5 w-3.5 text-emerald-600" /> Kandungan Klorofil kualitatif
                          </span>
                          <span className="font-mono font-bold text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded text-[10px]">
                            {dipMetrics.chlorophyllIndex}%
                          </span>
                        </div>
                        {/* Custom Bar progress meter */}
                        <div className="w-full bg-slate-200 h-2.5 rounded-full overflow-hidden">
                          <div
                            className="bg-emerald-600 h-full rounded-full transition-all duration-1000"
                            style={{ width: `${dipMetrics.chlorophyllIndex}%` }}
                          ></div>
                        </div>
                        <span className="text-[10px] text-slate-400">
                          {dipMetrics.chlorophyllIndex > 60 
                            ? "Kandungan hijau daun prima, mencerminkan fotosintesis aktif yang optimal."
                            : "Klorofil di bawah standar optimal. Mengindikasikan infeksi atau gangguan nutrisi."
                          }
                        </span>
                      </div>

                      {/* Lesion Area Ratio */}
                      <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 flex flex-col gap-2">
                        <div className="flex justify-between items-center text-xs">
                          <span className="font-bold text-slate-600 flex items-center gap-1">
                            <AlertTriangle className="h-3.5 w-3.5 text-amber-500" /> Rasio Area Lesi/Bercak
                          </span>
                          <span className={`font-mono font-bold px-1.5 py-0.5 rounded text-[10px] ${
                            dipMetrics.affectedRatio > 15 ? "bg-rose-100 text-rose-800" : "bg-emerald-100 text-emerald-800"
                          }`}>
                            {dipMetrics.affectedRatio}%
                          </span>
                        </div>
                        {/* Custom Bar progress meter */}
                        <div className="w-full bg-slate-200 h-2.5 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-1000 ${
                              result.status === "SAKIT" ? "bg-rose-500" : "bg-emerald-500"
                            }`}
                            style={{ width: `${dipMetrics.affectedRatio}%` }}
                          ></div>
                        </div>
                        <span className="text-[10px] text-slate-400">
                          {result.status === "SEHAT" 
                            ? "Tidak terdeteksi struktur bercak nekrotik abnormal yang merusak epidermis."
                            : `Sekitar ${dipMetrics.affectedRatio}% permukaan spesimen mengalami nekrosis/bercak kering.`
                          }
                        </span>
                      </div>
                    </div>

                    {/* RGB color channel histogram - SVG Render */}
                    <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 flex flex-col gap-3">
                      <div className="flex justify-between items-center text-xs">
                        <span className="font-bold text-slate-600">Distribusi Histogram Warna Saluran RGB</span>
                        <span className="text-[10px] text-slate-400">16 Bins Kecerahan Piksel</span>
                      </div>
                      
                      {/* SVG Bar Chart representing the red, green, blue distribution */}
                      <div className="h-28 w-full flex items-end justify-between gap-1 border-b border-slate-200 px-2">
                        {dipMetrics.histogram.r.map((val, idx) => {
                          const maxVal = Math.max(
                            ...dipMetrics.histogram.r,
                            ...dipMetrics.histogram.g,
                            ...dipMetrics.histogram.b
                          ) || 1;
                          
                          // heights
                          const rHeight = (val / maxVal) * 100;
                          const gHeight = (dipMetrics.histogram.g[idx] / maxVal) * 100;
                          const bHeight = (dipMetrics.histogram.b[idx] / maxVal) * 100;

                          return (
                            <div key={idx} className="flex-1 flex gap-[2px] items-end h-full">
                              <div
                                className="w-full bg-rose-500 rounded-t-xs hover:opacity-80 transition-all cursor-help"
                                style={{ height: `${Math.max(2, rHeight)}%` }}
                                title={`Red bin ${idx}: ${val}`}
                              ></div>
                              <div
                                className="w-full bg-emerald-600 rounded-t-xs hover:opacity-80 transition-all cursor-help"
                                style={{ height: `${Math.max(2, gHeight)}%` }}
                                title={`Green bin ${idx}: ${dipMetrics.histogram.g[idx]}`}
                              ></div>
                              <div
                                className="w-full bg-blue-500 rounded-t-xs hover:opacity-80 transition-all cursor-help"
                                style={{ height: `${Math.max(2, bHeight)}%` }}
                                title={`Blue bin ${idx}: ${dipMetrics.histogram.b[idx]}`}
                              ></div>
                            </div>
                          );
                        })}
                      </div>

                      {/* Legend */}
                      <div className="flex gap-4 justify-center text-[10px] font-semibold text-slate-500">
                        <span className="flex items-center gap-1.5">
                          <span className="h-2.5 w-2.5 rounded-full bg-rose-500 inline-block"></span> R (Saluran Merah)
                        </span>
                        <span className="flex items-center gap-1.5">
                          <span className="h-2.5 w-2.5 rounded-full bg-emerald-600 inline-block"></span> G (Saluran Hijau-Klorofil)
                        </span>
                        <span className="flex items-center gap-1.5">
                          <span className="h-2.5 w-2.5 rounded-full bg-blue-500 inline-block"></span> B (Saluran Biru)
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Actionable Recommendations List */}
                <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col gap-4" id="recommendations-card">
                  <h3 className="text-sm font-bold text-slate-800 flex items-center gap-1.5 border-b border-slate-100 pb-2">
                    <CheckCircle className="h-4 w-4 text-emerald-600" /> Rekomendasi & Penanganan Ahli Hortikultura
                  </h3>

                  <div className="flex flex-col gap-3.5">
                    {result.recommendations.map((rec, idx) => {
                      // Dynamic Icon picker based on key guidelines in Indonesian
                      let IconComponent = CheckCircle;
                      let colorClass = "bg-emerald-50 text-emerald-700 border-emerald-100";
                      
                      const lowerRec = rec.toLowerCase();
                      if (lowerRec.includes("semprot") || lowerRec.includes("fungisida") || lowerRec.includes("pestisida")) {
                        IconComponent = Sliders;
                        colorClass = "bg-rose-50 text-rose-700 border-rose-100";
                      } else if (lowerRec.includes("siram") || lowerRec.includes("air") || lowerRec.includes("kelembapan")) {
                        IconComponent = Droplet;
                        colorClass = "bg-blue-50 text-blue-700 border-blue-100";
                      } else if (lowerRec.includes("pangkas") || lowerRec.includes("potong") || lowerRec.includes("bersih")) {
                        IconComponent = Trash2;
                        colorClass = "bg-amber-50 text-amber-700 border-amber-100";
                      } else if (lowerRec.includes("pupuk") || lowerRec.includes("npk") || lowerRec.includes("nutrisi")) {
                        IconComponent = TrendingUp;
                        colorClass = "bg-purple-50 text-purple-700 border-purple-100";
                      }

                      return (
                        <div key={idx} className="flex gap-3.5 items-start p-3 bg-slate-50 border border-slate-100 rounded-xl">
                          <div className={`h-8 w-8 rounded-lg flex items-center justify-center shrink-0 border ${colorClass}`}>
                            <IconComponent className="h-4 w-4" />
                          </div>
                          <div>
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Saran #{idx + 1}</span>
                            <p className="text-xs text-slate-700 mt-0.5 leading-relaxed">{rec}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

              </div>
            )}
          </div>

        </div>

        {/* Disclaimer Note (Humble design-first aesthetic) */}
        <footer className="mt-8 border-t border-slate-200 pt-6 pb-12 flex flex-col md:flex-row gap-4 items-center justify-between text-slate-500 text-[11px] leading-relaxed">
          <div className="flex items-center gap-2 max-w-xl">
            <Info className="h-4 w-4 shrink-0 text-slate-400" />
            <p>
              <span className="font-bold text-slate-700">Disclaimer Agrikultur:</span> Hasil pemindaian sistem PhytoSkan ini berbasis analisis klorofil dan computer vision prediktif secara otomatis. Untuk pencegahan mewabahnya penyakit skala perkebunan besar secara serius, selalu konsultasikan sampel tanaman Anda dengan balai penyuluh pertanian setempat atau ahli fitopatologi.
            </p>
          </div>
          <div className="font-mono text-[10px]">
            Platform Version 1.2.0 (Stable Model)
          </div>
        </footer>
      </main>

      {/* History Sidebar Modal Overlay */}
      {showHistoryModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex justify-end z-50">
          <div className="bg-white w-full max-w-md h-full flex flex-col shadow-2xl relative animate-slide-in">
            {/* Header */}
            <div className="p-4 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <History className="h-5 w-5 text-emerald-600" />
                <h3 className="text-sm font-bold text-slate-900">Riwayat Analisis Anda</h3>
              </div>
              <button
                onClick={() => setShowHistoryModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Content List */}
            <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-3">
              {history.length === 0 ? (
                <div className="py-20 text-center text-slate-400 text-xs flex flex-col items-center gap-2">
                  <Calendar className="h-8 w-8 text-slate-300" />
                  Belum ada riwayat pemindaian terdahulu.
                </div>
              ) : (
                history.map((item) => (
                  <div
                    key={item.id}
                    className="p-3.5 bg-slate-50 border border-slate-200 hover:border-slate-300 rounded-xl flex gap-3.5 items-center cursor-pointer transition"
                    onClick={() => {
                      setErrorText(null);
                      setSelectedImages([item.image]);
                      setActiveImageIndex(0);
                      setResult(item.result);
                      if (item.dipMetrics) {
                        setDipMetrics(item.dipMetrics);
                      }
                      runDIPPipeline(item.image);
                      setShowHistoryModal(false);
                    }}
                  >
                    <div className="h-16 w-16 rounded-lg overflow-hidden border border-slate-200 shrink-0">
                      <img src={item.image} alt={item.result.plantName} className="h-full w-full object-cover" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full ${
                          item.result.status === "SEHAT" ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800"
                        }`}>
                          {item.result.status}
                        </span>
                        <span className="text-[10px] text-slate-400 font-mono">{item.date.split(",")[0]}</span>
                      </div>
                      <h4 className="text-xs font-bold text-slate-800 mt-1 truncate">
                        {item.result.plantName}
                      </h4>
                      <p className="text-[11px] text-slate-500 truncate mt-0.5">
                        {item.result.diseaseName !== "N/A" ? item.result.diseaseName : "Kondisi sehat optimal"}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Clear All action button */}
            {history.length > 0 && (
              <div className="p-4 border-t border-slate-100">
                <button
                  onClick={clearHistory}
                  className="w-full py-2 border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-bold rounded-xl flex items-center justify-center gap-2 transition"
                >
                  <Trash2 className="h-4 w-4" />
                  Bersihkan Seluruh Riwayat
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
