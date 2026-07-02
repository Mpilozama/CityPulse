import React, { useState, useEffect, useRef } from "react";
import { 
  PresetIncident, 
  AnalysisResult, 
  GpsCoordinates 
} from "./types";
import { WorkOrderCard } from "./components/WorkOrderCard";
import { 
  MapPin, 
  Calendar, 
  Compass, 
  Upload, 
  CheckCircle, 
  AlertCircle, 
  AlertTriangle, 
  Loader2, 
  RefreshCw, 
  FileJson, 
  Activity, 
  Info, 
  Heart, 
  ChevronRight, 
  HelpCircle,
  ThumbsUp,
  Map,
  Sparkles,
  Database,
  Clock
} from "lucide-react";

export default function App() {
  // Preset incidents list
  const [presets, setPresets] = useState<PresetIncident[]>([]);
  const [selectedPresetKey, setSelectedPresetKey] = useState<string>("pothole");
  
  // Custom inputs
  const [customImage, setCustomImage] = useState<string | null>(null);
  const [customImageFile, setCustomImageFile] = useState<File | null>(null);
  const [description, setDescription] = useState<string>("");
  const [gps, setGps] = useState<GpsCoordinates>({
    latitude: -26.2386,
    longitude: 27.9044,
    address: "Vilakazi Street, Orlando West, Soweto, 1804"
  });
  const [timestamp, setTimestamp] = useState<string>(new Date().toISOString().substring(0, 16));
  
  // Engine states
  const [loading, setLoading] = useState<boolean>(false);
  const [loadingStep, setLoadingStep] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const [showJsonRaw, setShowJsonRaw] = useState<boolean>(false);
  const [dragActive, setDragActive] = useState<boolean>(false);
  const [systemTime, setSystemTime] = useState<string>("");

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Update real-time clocks
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setSystemTime(now.toLocaleTimeString("en-ZA") + " (SAST)");
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Fetch preset scenarios from Express on mount
  useEffect(() => {
    const fetchPresets = async () => {
      try {
        const response = await fetch("/api/presets");
        if (response.ok) {
          const data = await response.json();
          setPresets(data.presets);
          
          // Set initial default description to matching preset
          const potholePreset = data.presets.find((p: any) => p.key === "pothole");
          if (potholePreset) {
            setDescription(potholePreset.description);
            setGps(potholePreset.gps);
            setTimestamp(potholePreset.timestamp.substring(0, 16));
          }
        }
      } catch (err) {
        console.error("Failed to load presets from server, using local fallbacks:", err);
        // Fallback static preset data in case of connection latency
        const fallbackPresets: PresetIncident[] = [
          {
            key: "pothole",
            title: "Soweto Pothole Cluster",
            category: "Road Infrastructure",
            description: "Yoh, there is a massive pothole cluster here on Vilakazi Street! The cars are swerving into oncoming traffic to dodge it. One taxi almost crashed into a fence this morning. Bathong, this is dangerous before school starting!",
            imageUrl: "/presets/pothole.jpg",
            gps: { latitude: -26.2386, longitude: 27.9044, address: "Vilakazi Street, Orlando West, Soweto, 1804" },
            timestamp: "2026-07-02T07:30:00+02:00"
          },
          {
            key: "burst_pipe",
            title: "Mitchells Plain Burst Pipe",
            category: "Water Services",
            description: "Awe, there's a serious pipe burst by Jaftha K Masemola Road. Clear drinking water is gushing like a fountain, flooding the whole street. Our water pressure at home went completely flat. Please send a team, thousands of litres are wasting here!",
            imageUrl: "/presets/burst_pipe.jpg",
            gps: { latitude: -34.0271, longitude: 18.6114, address: "Jaftha K Masemola Road, Mitchells Plain, Cape Town, 7785" },
            timestamp: "2026-07-02T08:15:00+02:00"
          },
          {
            key: "dumping",
            title: "Alexandria Illegal Dumping Site",
            category: "Waste Management",
            description: "People are dumping trash again near the community park in Alex. There are plastic bags, old tyres, and food scraps rotting in the sun. The flies are too much, and cows are feeding on the plastic. Ek se, it smells terrible!",
            imageUrl: "/presets/dumping.jpg",
            gps: { latitude: -26.1044, longitude: 28.0934, address: "12th Avenue, Alexandra, Johannesburg, 2014" },
            timestamp: "2026-07-02T09:40:00+02:00"
          },
          {
            key: "traffic_light",
            title: "Durban CBD Hanging Traffic Light",
            category: "Traffic Signals",
            description: "Ngicela usizo! The traffic light at the corner of Pixley KaSeme and West Street is hanging loose by its wires after yesterday's storm. It's swaying in the wind and could fall onto a pedestrian or bus at any second. High danger!",
            imageUrl: "/presets/traffic_light.jpg",
            gps: { latitude: -29.8587, longitude: 31.0218, address: "Pixley KaSeme Street & West Street, Durban CBD, 4001" },
            timestamp: "2026-07-02T11:05:00+02:00"
          }
        ];
        setPresets(fallbackPresets);
        setDescription(fallbackPresets[0].description);
        setGps(fallbackPresets[0].gps);
        setTimestamp(fallbackPresets[0].timestamp.substring(0, 16));
      }
    };
    fetchPresets();
  }, []);

  // Handle preset click selection
  const handleSelectPreset = (key: string) => {
    setSelectedPresetKey(key);
    setCustomImage(null);
    setCustomImageFile(null);
    
    const matched = presets.find(p => p.key === key);
    if (matched) {
      setDescription(matched.description);
      setGps(matched.gps);
      // Format ISO offset into datetime-local format
      setTimestamp(matched.timestamp.substring(0, 16));
    }
  };

  // Drag and drop events
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processImageFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processImageFile(e.target.files[0]);
    }
  };

  const processImageFile = (file: File) => {
    if (!file.type.startsWith("image/")) {
      setError("Please drop/upload a valid image file.");
      return;
    }
    setCustomImageFile(file);
    setSelectedPresetKey("");
    
    const reader = new FileReader();
    reader.onload = (event) => {
      if (event.target?.result) {
        setCustomImage(event.target.result as string);
        // Reset description and gps with generic values for custom uploads
        setDescription("Exposed infrastructure hazard noticed. Needs urgent inspection.");
        setGps({
          latitude: -26.2041,
          longitude: 28.0473,
          address: "Gauteng Municipal District, South Africa"
        });
        setTimestamp(new Date().toISOString().substring(0, 16));
      }
    };
    reader.readAsDataURL(file);
  };

  // Quick Slang Appenders
  const appendSlang = (slangText: string) => {
    setDescription(prev => {
      if (prev.endsWith(" ") || prev === "") {
        return prev + slangText;
      }
      return prev + " " + slangText;
    });
  };

  // Browser Geolocation integration
  const fetchCurrentLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setGps({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            address: "Live Captured Coordinates"
          });
        },
        () => {
          setError("Could not access browser location. Defaulting to municipal templates.");
        }
      );
    } else {
      setError("Geolocation is not supported by your browser.");
    }
  };

  // Cycle realistic operations center logs during analysis
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (loading) {
      timer = setInterval(() => {
        setLoadingStep(prev => (prev + 1) % 5);
      }, 2200);
    } else {
      setLoadingStep(0);
    }
    return () => clearInterval(timer);
  }, [loading]);

  const loadingMessages = [
    "Receiving citizen payload via CityPulse Gateway...",
    "Ingesting and translating South African colloquial slang context...",
    "Executing computer-vision analysis on infrastructure image layers...",
    "Calculating risk escalation index and municipal urgency matrices...",
    "Drafting official work order repairs and calculating city health changes..."
  ];

  // Call the full-stack server backend
  const handleAnalyze = async () => {
    setLoading(true);
    setError(null);
    setAnalysisResult(null);

    try {
      const payload: any = {
        description,
        gps,
        timestamp: new Date(timestamp).toISOString(),
      };

      if (selectedPresetKey) {
        payload.presetKey = selectedPresetKey;
      } else if (customImage) {
        payload.image = customImage;
      } else {
        throw new Error("Please select an incident template or upload a custom image.");
      }

      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || "Failed to analyze incident.");
      }

      const result: AnalysisResult = await response.json();
      setAnalysisResult(result);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "An unexpected error occurred while communicating with CityPulse AI.");
    } finally {
      setLoading(false);
    }
  };

  // Helper colors for severity level display
  const getSeverityBadgeColor = (severity: string) => {
    switch (severity.toLowerCase()) {
      case "low":
        return "bg-emerald-500/10 text-emerald-400 border-emerald-500/20";
      case "medium":
        return "bg-yellow-500/10 text-yellow-400 border-yellow-500/20";
      case "high":
        return "bg-orange-500/10 text-orange-400 border-orange-500/20";
      case "critical":
        return "bg-red-500/10 text-red-400 border-red-500/20";
      case "emergency":
        return "bg-red-600 text-white border-red-700 animate-pulse";
      default:
        return "bg-white/5 text-white/60 border-white/10";
    }
  };

  const getPriorityBadgeColor = (priority: string) => {
    switch (priority.toLowerCase()) {
      case "routine":
        return "bg-white/5 text-white/60 border-white/10";
      case "low priority":
        return "bg-emerald-500/10 text-emerald-400 border-emerald-500/20";
      case "medium priority":
        return "bg-yellow-500/10 text-yellow-400 border-yellow-500/20";
      case "high priority":
        return "bg-orange-500/10 text-orange-400 border-orange-500/20";
      case "emergency":
        return "bg-red-500/10 text-red-400 border-red-500/20";
      default:
        return "bg-blue-500/10 text-blue-400 border-blue-500/20";
    }
  };

  return (
    <div className="min-h-screen bg-[#09090b] text-[#fafafa] font-sans flex flex-col antialiased">
      
      {/* Top Professional Operations Header */}
      <header className="bg-[#09090b] border-b border-white/10 px-6 py-4 flex flex-col sm:flex-row justify-between items-center gap-4 sticky top-0 z-50">
        <div className="flex items-center gap-3">
          {/* Logo Badge */}
          <div className="w-10 h-10 bg-blue-600 rounded flex items-center justify-center font-bold text-xl text-white">
            CP
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-white font-bold text-lg tracking-tight uppercase leading-none font-sans">
                CityPulse AI <span className="text-blue-500 text-xs ml-2">Municipal Command</span>
              </h1>
              <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-mono text-[9px] uppercase px-2 py-0.5 rounded tracking-wider pulse-glow">
                ● ONLINE
              </span>
            </div>
            <p className="text-[10px] font-mono tracking-widest text-white/40 uppercase mt-1">
              eTHEKWINI METROPOLITAN • SECTOR 4-B • SA COGDA COORDINATED
            </p>
          </div>
        </div>

        {/* Live status indicators */}
        <div className="flex items-center gap-6">
          <div className="text-right">
            <p className="text-[10px] text-white/40 uppercase tracking-tighter">System Status</p>
            <p className="text-xs font-semibold text-emerald-400 font-mono">OPERATIONAL • AI CORE ACTIVE</p>
          </div>
          <div className="h-10 w-px bg-white/10 hidden md:block"></div>
          <div className="text-right hidden md:block">
            <p className="text-[10px] text-white/40 uppercase tracking-tighter">System Time</p>
            <p className="text-xs font-semibold font-mono text-white/90">{systemTime || "CONNECTING..."}</p>
          </div>
        </div>
      </header>

      {/* Main Panel Dashboard Grid */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* LEFT COLUMN: Citizen Dispatch Portal (Input) */}
        <section className="lg:col-span-5 flex flex-col gap-6">
          
          {/* Card Wrapper */}
          <div className="bg-[#18181b] border border-white/5 rounded-lg p-6 flex flex-col gap-5">
            <div>
              <h2 className="text-sm font-bold text-white uppercase tracking-tight flex items-center gap-2">
                <Compass className="w-5 h-5 text-blue-500" />
                Citizen Dispatch Portal
              </h2>
              <p className="text-xs text-white/50 mt-1">
                Report local South African infrastructure defects with real-time photographs, slang, and GPS positioning.
              </p>
            </div>

            {/* Template Selection Tabs */}
            <div className="space-y-2">
              <label className="text-[10px] font-bold text-blue-400 font-mono uppercase tracking-wider block">
                Select Municipal Incident Preset
              </label>
              <div className="grid grid-cols-2 gap-2">
                {presets.map((preset) => (
                  <button
                    key={preset.key}
                    onClick={() => handleSelectPreset(preset.key)}
                    className={`text-left p-2 rounded border transition-all duration-200 text-xs flex flex-col gap-1.5 overflow-hidden ${
                      selectedPresetKey === preset.key
                        ? "border-blue-500/50 bg-blue-500/10 ring-1 ring-blue-500"
                        : "border-white/5 bg-white/5 hover:bg-white/10 text-white/80 hover:text-white"
                    }`}
                  >
                    <div className="w-full h-16 rounded bg-black/50 overflow-hidden relative">
                      <img
                        src={preset.imageUrl}
                        alt={preset.title}
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                      <span className="absolute bottom-1 right-1 bg-black/80 text-white font-mono text-[8px] px-1.5 py-0.5 rounded">
                        {preset.category.split(" ")[0]}
                      </span>
                    </div>
                    <span className="font-semibold text-white truncate w-full">
                      {preset.title}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* OR Custom Upload dropzone */}
            <div className="relative">
              <div className="absolute inset-0 flex items-center" aria-hidden="true">
                <div className="w-full border-t border-white/5" />
              </div>
              <div className="relative flex justify-center text-xs uppercase font-mono">
                <span className="bg-[#18181b] px-2 text-white/40 font-semibold">OR CUSTOM REPORT</span>
              </div>
            </div>

            {/* Dropzone area */}
            <div
              onDragEnter={handleDrag}
              onDragOver={handleDrag}
              onDragLeave={handleDrag}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded p-6 flex flex-col items-center justify-center gap-2 cursor-pointer transition-all duration-200 ${
                dragActive
                  ? "border-blue-500 bg-blue-500/10"
                  : customImage
                  ? "border-blue-500 bg-blue-500/5"
                  : "border-white/10 bg-white/5 hover:bg-white/10 text-white/70 hover:text-white"
              }`}
            >
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                className="hidden"
                accept="image/*"
              />
              {customImage ? (
                <div className="w-full flex flex-col items-center gap-2">
                  <div className="w-32 h-24 rounded overflow-hidden relative border border-white/10 shadow-sm bg-black">
                    <img
                      src={customImage}
                      alt="Uploaded hazard"
                      className="w-full h-full object-cover"
                    />
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setCustomImage(null);
                        setCustomImageFile(null);
                        setSelectedPresetKey("pothole");
                        const matched = presets.find(p => p.key === "pothole");
                        if (matched) {
                          setDescription(matched.description);
                          setGps(matched.gps);
                        }
                      }}
                      className="absolute top-1 right-1 bg-red-600 hover:bg-red-700 text-white p-1 rounded shadow-md text-[10px] transition-all"
                    >
                      ✕
                    </button>
                  </div>
                  <span className="text-xs text-blue-400 font-semibold">
                    Custom Photo Uploaded Successfully
                  </span>
                </div>
              ) : (
                <>
                  <div className="p-3 bg-white/5 rounded text-white/60">
                    <Upload className="w-5 h-5" />
                  </div>
                  <p className="text-xs text-white/80 font-semibold text-center">
                    Drag & Drop Incident Photograph
                  </p>
                  <p className="text-[10px] text-white/40 text-center font-mono">
                    PNG, JPG or WEBP (Max 15MB)
                  </p>
                </>
              )}
            </div>

            {/* Description Textarea */}
            <div className="flex flex-col gap-1.5">
              <div className="flex justify-between items-center">
                <label className="text-[10px] font-bold text-white/40 font-mono uppercase tracking-wider">
                  Report Description
                </label>
                <span className="text-[10px] text-blue-400 font-mono font-bold">
                  S.A. Slang / Language Friendly
                </span>
              </div>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Yoh, describe what's happening ek se... mixed languages welcome!"
                className="w-full h-24 bg-black/40 border border-white/5 rounded p-3 text-xs text-white placeholder-white/30 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:bg-black/60 resize-none"
              />
              
              {/* Slang Quick Tags */}
              <div className="flex flex-wrap gap-1.5 items-center mt-1">
                <span className="text-[9px] font-bold text-white/40 font-mono uppercase mr-1">Slang Helpers:</span>
                {[
                  { tag: "Yoh!", tooltip: "Expresses shock/disbelief" },
                  { tag: "Awe ek se!", tooltip: "Local greeting / attention" },
                  { tag: "Bathong!", tooltip: "Expresses concern/surprise" },
                  { tag: "Ngicela usizo!", tooltip: "Please help (isiZulu)" },
                  { tag: "A Serious Waste!", tooltip: "Wasting resources" }
                ].map((s) => (
                  <button
                    key={s.tag}
                    onClick={() => appendSlang(s.tag)}
                    title={s.tooltip}
                    className="bg-white/5 hover:bg-blue-500/10 text-white/70 hover:text-white border border-white/5 hover:border-blue-500/30 text-[10px] px-2 py-0.5 rounded font-mono transition-all"
                  >
                    {s.tag}
                  </button>
                ))}
              </div>
            </div>

            {/* Location Picker & Timeline */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <div className="flex justify-between items-center">
                  <label className="text-[10px] font-bold text-white/40 font-mono uppercase tracking-wider">
                    Site Location
                  </label>
                  <button
                    onClick={fetchCurrentLocation}
                    className="text-[10px] text-blue-400 font-semibold hover:underline"
                    title="Retrieve live GPS from browser"
                  >
                    Use GPS
                  </button>
                </div>
                <div className="bg-black/40 p-2.5 rounded border border-white/5 font-mono text-[10px] text-white/80 space-y-1">
                  <p className="font-semibold text-white truncate">
                    {gps.address || "South Africa"}
                  </p>
                  <p className="text-white/40">LAT: {gps.latitude.toFixed(5)}</p>
                  <p className="text-white/40">LNG: {gps.longitude.toFixed(5)}</p>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-bold text-white/40 font-mono uppercase tracking-wider">
                  Incident Time
                </label>
                <input
                  type="datetime-local"
                  value={timestamp}
                  onChange={(e) => setTimestamp(e.target.value)}
                  className="w-full bg-black/40 border border-white/5 rounded p-2.5 text-xs text-white font-mono focus:outline-none focus:ring-1 focus:ring-blue-500 focus:bg-black/60"
                />
              </div>
            </div>

            {/* Primary Submit Button */}
            <button
              onClick={handleAnalyze}
              disabled={loading || (!selectedPresetKey && !customImage) || !description.trim()}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-white/5 disabled:text-white/20 disabled:cursor-not-allowed text-white font-bold text-xs py-3 px-4 rounded uppercase tracking-wider transition-all duration-200 flex items-center justify-center gap-2 mt-2"
              id="btn-analyze-incident"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Analyzing Incident Core...
                </>
              ) : (
                <>
                  <Activity className="w-4 h-4" />
                  Dispatch CityPulse AI Analyzer
                </>
              )}
            </button>
          </div>
        </section>

        {/* RIGHT COLUMN: Operational Control Panel (Output) */}
        <section className="lg:col-span-7 flex flex-col gap-6">
          
          {/* Main Container */}
          <div className="bg-[#18181b] border border-white/5 rounded-lg overflow-hidden flex flex-col min-h-[600px]">
            
            {/* Tab/Action Header */}
            <div className="bg-white/5 border-b border-white/5 px-6 py-4 flex flex-wrap justify-between items-center gap-4">
              <div className="flex items-center gap-2">
                <Activity className="w-5 h-5 text-blue-500" />
                <h2 className="text-sm font-bold text-white uppercase tracking-tight font-sans">
                  Operations Control Dashboard
                </h2>
              </div>

              {/* Toggles */}
              {analysisResult && (
                <div className="flex bg-black/50 rounded p-0.5 text-[11px] font-mono border border-white/5">
                  <button
                    onClick={() => setShowJsonRaw(false)}
                    className={`px-3 py-1 rounded transition-all font-semibold ${
                      !showJsonRaw
                        ? "bg-blue-600 text-white shadow-xs"
                        : "text-white/40 hover:text-white"
                    }`}
                  >
                    Control Panel
                  </button>
                  <button
                    onClick={() => setShowJsonRaw(true)}
                    className={`px-3 py-1 rounded transition-all font-semibold ${
                      showJsonRaw
                        ? "bg-blue-600 text-white shadow-xs"
                        : "text-white/40 hover:text-white"
                    }`}
                  >
                    Raw JSON Output
                  </button>
                </div>
              )}
            </div>

            {/* Dynamic Panel Content */}
            <div className="p-6 flex-1 flex flex-col bg-[#18181b]">
              
              {loading ? (
                /* LOADING STATE */
                <div className="flex-1 flex flex-col items-center justify-center py-20 px-6 max-w-md mx-auto text-center gap-6">
                  <div className="relative">
                    {/* Ring animation */}
                    <div className="absolute inset-0 rounded-full border-4 border-blue-500/20 animate-pulse" />
                    <div className="p-4 bg-white/5 text-blue-500 rounded shadow-inner relative">
                      <Loader2 className="w-10 h-10 animate-spin" />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <h3 className="font-bold text-white text-sm font-sans tracking-wide uppercase">
                      CityPulse AI Thinking Engine Active
                    </h3>
                    <p className="text-xs text-white/50 font-mono min-h-[32px] transition-all">
                      {loadingMessages[loadingStep]}
                    </p>
                  </div>

                  {/* Tiny progress simulator */}
                  <div className="w-full bg-white/5 h-1 rounded overflow-hidden">
                    <div 
                      className="bg-blue-600 h-full transition-all duration-1000 ease-out"
                      style={{ width: `${(loadingStep + 1) * 20}%` }}
                    />
                  </div>
                </div>

              ) : error ? (
                /* ERROR STATE */
                <div className="flex-1 flex flex-col items-center justify-center text-center p-8 max-w-md mx-auto gap-4">
                  <div className="p-3 bg-red-500/10 text-red-500 rounded border border-red-500/20">
                    <AlertTriangle className="w-8 h-8" />
                  </div>
                  <div>
                    <h3 className="font-bold text-white text-sm uppercase font-mono tracking-wide">
                      ANALYSIS ENGINE BLOCKAGE
                    </h3>
                    <p className="text-xs text-red-400 mt-2 font-medium bg-red-500/5 border border-red-500/10 rounded p-3">
                      {error}
                    </p>
                  </div>
                  <button
                    onClick={handleAnalyze}
                    className="flex items-center gap-1.5 text-xs text-blue-400 hover:text-blue-300 font-semibold mt-2"
                  >
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Retry Analysis Dispatch
                  </button>
                </div>

              ) : !analysisResult ? (
                /* EMPTY STATE */
                <div className="flex-1 flex flex-col items-center justify-center text-center p-8 max-w-lg mx-auto gap-6 my-auto">
                  <div className="p-4 bg-white/5 text-white/40 rounded border border-white/5">
                    <Map className="w-12 h-12" />
                  </div>
                  <div className="space-y-2">
                    <h3 className="font-bold text-white text-sm uppercase font-sans tracking-wider">
                      System Awaiting Incident Dispatch
                    </h3>
                    <p className="text-xs text-white/50 leading-relaxed max-w-sm">
                      Select one of our South African preset incident scenarios on the left, or upload your own, and click the <strong className="text-blue-400">Dispatch</strong> button to invoke live Gemini operational analysis.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full mt-2 text-left">
                    <div className="bg-white/5 p-3 rounded border border-white/5 flex gap-2.5 items-start">
                      <Sparkles className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                      <div>
                        <h4 className="text-[11px] font-bold text-white font-mono uppercase">AI Verification</h4>
                        <p className="text-[10px] text-white/50 leading-snug mt-0.5">Cross-checks image context with user descriptions, confirming accuracy.</p>
                      </div>
                    </div>
                    <div className="bg-white/5 p-3 rounded border border-white/5 flex gap-2.5 items-start">
                      <Activity className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      <div>
                        <h4 className="text-[11px] font-bold text-white font-mono uppercase">Predictive Risk</h4>
                        <p className="text-[10px] text-white/50 leading-snug mt-0.5">Calculates downstream infrastructure erosion, water wastage, and hazard impact.</p>
                      </div>
                    </div>
                  </div>
                </div>

              ) : showJsonRaw ? (
                /* RAW JSON TAB VIEW */
                <div className="flex-1 flex flex-col gap-3 font-mono text-xs">
                  <div className="flex justify-between items-center bg-[#09090b] text-white/40 px-4 py-2 rounded-t border border-white/5 border-b-0">
                    <span className="text-[10px] uppercase font-bold tracking-widest text-blue-400 flex items-center gap-1.5">
                      <FileJson className="w-3.5 h-3.5" /> VALIDATED_MUNICIPAL_JSON
                    </span>
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(JSON.stringify(analysisResult, null, 2));
                        alert("Copied to clipboard!");
                      }}
                      className="text-[10px] hover:text-white underline"
                    >
                      Copy Raw JSON
                    </button>
                  </div>
                  <pre className="bg-[#09090b] text-zinc-100 p-4 rounded-b border border-white/5 overflow-x-auto max-h-[500px] leading-relaxed font-semibold">
                    {JSON.stringify(analysisResult, null, 2)}
                  </pre>
                </div>

              ) : (
                /* DETAILED OPERATIONAL PANEL VIEW */
                <div className="space-y-6 animate-fade-in">
                  
                  {/* Analysis Metadata Banner */}
                  <div className="bg-[#09090b] rounded p-5 border border-white/10 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 shadow-md relative overflow-hidden">
                    {/* Background faint mesh layout */}
                    <div className="absolute right-0 top-0 opacity-[0.03] select-none pointer-events-none transform translate-x-12 -translate-y-12">
                      <Heart className="w-48 h-48 text-white" />
                    </div>

                    <div className="space-y-1.5 relative z-10">
                      <div className="flex items-center gap-2">
                        <span className="bg-indigo-500/20 text-indigo-400 border border-indigo-500/40 font-mono text-[9px] uppercase px-2 py-0.5 rounded-full tracking-wider">
                          TICKET DISPATCHED
                        </span>
                        <span className="text-slate-500 font-mono text-[10px]">
                          CONFIDENCE: {analysisResult.incident_metadata.confidence_score}%
                        </span>
                      </div>
                      <h3 className="text-white text-lg font-bold font-sans tracking-tight">
                        {analysisResult.incident_metadata.detected_issue}
                      </h3>
                      <p className="text-xs text-slate-400 flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-slate-500" />
                        {analysisResult.incident_metadata.municipality}
                      </p>
                    </div>

                    <div className="flex flex-col gap-1 items-left sm:items-end font-mono">
                      <div className="text-[9px] text-slate-500 uppercase tracking-widest">URGENCY GRADE</div>
                      <div className="text-2xl font-black text-white">{analysisResult.decision_engine.urgency_score}<span className="text-xs font-normal text-slate-400">/100</span></div>
                      <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${getPriorityBadgeColor(analysisResult.decision_engine.priority_level)}`}>
                        {analysisResult.decision_engine.priority_level}
                      </span>
                    </div>
                  </div>

                  {/* Core Status Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="bg-black/30 p-4 rounded border border-white/5">
                      <span className="text-[9px] text-white/40 font-mono uppercase tracking-widest block mb-1">Asset Category</span>
                      <span className="text-xs font-bold text-white/90 font-sans">{analysisResult.incident_metadata.category}</span>
                    </div>
                    <div className="bg-black/30 p-4 rounded border border-white/5">
                      <span className="text-[9px] text-white/40 font-mono uppercase tracking-widest block mb-1">Severity Rating</span>
                      <span className={`text-xs font-bold px-2 py-0.5 rounded border ${getSeverityBadgeColor(analysisResult.incident_metadata.severity)}`}>
                        {analysisResult.incident_metadata.severity}
                      </span>
                    </div>
                    <div className="bg-black/30 p-4 rounded border border-white/5">
                      <span className="text-[9px] text-white/40 font-mono uppercase tracking-widest block mb-1">Citizen Verification</span>
                      <span className={`text-xs font-bold flex items-center gap-1 ${analysisResult.verification.image_matches_description ? "text-emerald-400" : "text-amber-400"}`}>
                        {analysisResult.verification.image_matches_description ? (
                          <>
                            <CheckCircle className="w-3.5 h-3.5" />
                            Match Confirmed
                          </>
                        ) : (
                          <>
                            <AlertTriangle className="w-3.5 h-3.5" />
                            Discrepancy Detected
                          </>
                        )}
                        <span className="text-[10px] font-normal text-white/40">({analysisResult.verification.verification_confidence}%)</span>
                      </span>
                    </div>
                  </div>

                  {/* Verification Note Callout */}
                  <div className="bg-white/5 border border-white/5 rounded p-4 flex gap-3 items-start">
                    <Info className="w-4 h-4 text-white/60 shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <h4 className="text-[10px] font-bold text-white/80 font-mono uppercase tracking-widest">Verification & Language Notes</h4>
                      <p className="text-xs text-white/60 leading-relaxed font-sans">{analysisResult.verification.notes}</p>
                    </div>
                  </div>

                  {/* Urgency Gauge & Decision Reasoning */}
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-6 bg-black/30 p-6 rounded border border-white/5">
                    
                    {/* SVG Urgency Dial Gauge */}
                    <div className="md:col-span-4 flex flex-col items-center justify-center border-b md:border-b-0 md:border-r border-white/5 pb-4 md:pb-0 md:pr-4">
                      <span className="text-[9px] text-white/40 font-mono uppercase tracking-widest mb-3">URGENCY SPECTRUM</span>
                      <div className="relative w-32 h-20 flex items-center justify-center overflow-hidden">
                        {/* Gauge SVG Arc */}
                        <svg className="absolute top-0 w-32 h-32" viewBox="0 0 100 100">
                          {/* Background trail */}
                          <path
                            d="M 20,80 A 40,40 0 1,1 80,80"
                            fill="none"
                            stroke="rgba(255,255,255,0.05)"
                            strokeWidth="10"
                            strokeLinecap="round"
                          />
                          {/* Progress arc */}
                          <path
                            d="M 20,80 A 40,40 0 1,1 80,80"
                            fill="none"
                            stroke={analysisResult.decision_engine.urgency_score > 75 ? "#ef4444" : analysisResult.decision_engine.urgency_score > 40 ? "#f59e0b" : "#10b981"}
                            strokeWidth="10"
                            strokeLinecap="round"
                            strokeDasharray="188"
                            strokeDashoffset={188 - (188 * (analysisResult.decision_engine.urgency_score / 100) * 0.75)} // Offset constrained for semicircle
                          />
                        </svg>
                        <div className="absolute top-10 flex flex-col items-center text-center">
                          <span className="text-2xl font-black text-white">{analysisResult.decision_engine.urgency_score}</span>
                          <span className="text-[8px] font-mono font-bold text-white/40 uppercase tracking-widest">SCORE</span>
                        </div>
                      </div>
                      <p className="text-[10px] text-center text-white/50 font-semibold uppercase mt-1">
                        Priority: {analysisResult.decision_engine.priority_level}
                      </p>
                    </div>

                    {/* Decision Reasoning List */}
                    <div className="md:col-span-8 space-y-3">
                      <h4 className="text-xs font-bold font-mono text-white/80 uppercase tracking-wider flex items-center gap-1.5">
                        <Activity className="w-4 h-4 text-blue-400" />
                        Operational Decision Rationale
                      </h4>
                      <ul className="space-y-1.5">
                        {analysisResult.decision_engine.reasoning.map((reason, index) => (
                          <li key={index} className="flex gap-2 text-xs text-white/60 items-start">
                            <span className="w-1.5 h-1.5 bg-blue-500 rounded-full shrink-0 mt-1.5" />
                            <span>{reason}</span>
                          </li>
                        ))}
                      </ul>
                      
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 mt-3 border-t border-white/5 text-xs font-mono">
                        <div>
                          <span className="text-[9px] text-white/40 uppercase block">Est. Citizens Affected</span>
                          <span className="font-semibold text-white">{analysisResult.decision_engine.estimated_people_affected}</span>
                        </div>
                        <div>
                          <span className="text-[9px] text-white/40 uppercase block">Immediate Community Fix Benefit</span>
                          <span className="font-semibold text-white">{analysisResult.decision_engine.estimated_community_benefit}</span>
                        </div>
                      </div>
                    </div>

                  </div>

                  {/* Context and Smart Observations */}
                  <div className="bg-black/30 p-6 rounded border border-white/5 space-y-4">
                    <div>
                      <h4 className="text-xs font-bold font-mono text-white/80 uppercase tracking-wider">
                        Technical Report Summary
                      </h4>
                      <p className="text-xs text-white/70 leading-relaxed mt-1 font-sans font-medium">
                        {analysisResult.context_analysis.summary}
                      </p>
                    </div>

                    <div className="border-t border-white/5 pt-4">
                      <h4 className="text-xs font-bold font-mono text-white/80 uppercase tracking-wider mb-2">
                        Smart AI Observations (Inspector Level Details)
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {analysisResult.context_analysis.smart_observations.map((obs, idx) => (
                          <div key={idx} className="bg-white/5 border border-white/5 rounded p-2.5 flex items-start gap-2">
                            <ChevronRight className="w-3.5 h-3.5 text-blue-400 shrink-0 mt-0.5" />
                            <span className="text-xs text-white/80 leading-tight">{obs}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Predictive Hazards & Municipal City Health Index */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    
                    {/* Predictive AI Box */}
                    <div className="bg-black/30 p-6 rounded border border-white/5 space-y-3.5">
                      <h4 className="text-xs font-bold font-mono text-white/90 uppercase tracking-wider flex items-center gap-1.5">
                        <AlertTriangle className="w-4 h-4 text-amber-500" />
                        Infrastructure Degradation Risks
                      </h4>
                      <div className="space-y-3 text-xs">
                        <div>
                          <span className="text-[9px] text-white/40 font-mono uppercase block">Predicted Escalation Pathway</span>
                          <p className="font-medium text-white/70 leading-snug">{analysisResult.predictive_ai.predicted_escalation}</p>
                        </div>
                        <div>
                          <span className="text-[9px] text-white/40 font-mono uppercase block">Risk if Ignored</span>
                          <p className="font-medium text-white/70 leading-snug">{analysisResult.predictive_ai.risk_if_ignored}</p>
                        </div>
                        <div className="bg-amber-500/10 text-amber-300 border border-amber-500/20 p-2.5 rounded flex items-center justify-between">
                          <span className="font-bold text-[10px] uppercase font-mono tracking-wider">Critical Intervention Window:</span>
                          <span className="font-bold text-xs">{analysisResult.predictive_ai.estimated_response_window}</span>
                        </div>
                      </div>
                    </div>

                    {/* City Health Index Box */}
                    <div className="bg-black/30 p-6 rounded border border-white/5 space-y-4 relative overflow-hidden">
                      {/* Decorative glowing health orb */}
                      <div className="absolute -right-6 -bottom-6 w-24 h-24 bg-blue-500/5 blur-xl rounded-full" />
                      
                      <h4 className="text-xs font-bold font-mono text-blue-400 uppercase tracking-wider flex items-center gap-1.5">
                        <Activity className="w-4 h-4" />
                        Municipal City Health Metric
                      </h4>
                      
                      <div className="space-y-3 text-xs">
                        <div>
                          <span className="text-[9px] text-white/40 font-mono uppercase block">Affected Asset Sector</span>
                          <span className="font-bold text-sm text-white tracking-wide">{analysisResult.city_health.primary_sector}</span>
                        </div>
                        
                        <div className="grid grid-cols-2 gap-4 pt-2">
                          <div className="bg-[#09090b] border border-white/5 p-3 rounded">
                            <span className="text-[9px] text-white/40 font-mono uppercase block">Sector Health Index</span>
                            <span className="text-sm font-extrabold text-red-400 font-mono mt-1 block">
                              {analysisResult.city_health.sector_health_change}
                            </span>
                          </div>
                          <div className="bg-[#09090b] border border-white/5 p-3 rounded">
                            <span className="text-[9px] text-white/40 font-mono uppercase block">Cumulative City Impact</span>
                            <span className="text-sm font-extrabold text-red-400 font-mono mt-1 block">
                              {analysisResult.city_health.overall_city_health_change}
                            </span>
                          </div>
                        </div>

                        <p className="text-[10px] text-white/50 leading-relaxed pt-1.5 border-t border-white/5">
                          This incident degrades local asset health scores. Repair dispatch will restore city operational standards to baseline levels.
                        </p>
                      </div>
                    </div>

                  </div>

                  {/* Technical Work Order Job Card */}
                  <WorkOrderCard
                    workOrder={analysisResult.work_order}
                    metadata={analysisResult.incident_metadata}
                    gps={gps}
                    timestamp={timestamp}
                  />

                  {/* Citizen Response Guidance */}
                  <div className="bg-emerald-500/10 border border-emerald-500/20 rounded p-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className={`w-2.5 h-2.5 rounded-full ${analysisResult.citizen_guidance.safe_to_remain_nearby ? "bg-emerald-500" : "bg-red-500 animate-pulse"}`} />
                        <span className="text-xs font-bold font-mono uppercase text-emerald-400">
                          {analysisResult.citizen_guidance.safe_to_remain_nearby ? "Safe to Remain Nearby" : "Danger - Keep Clearance Zone"}
                        </span>
                      </div>
                      <p className="text-xs text-white/70 leading-relaxed font-sans mt-1">
                        <strong>Advice:</strong> {analysisResult.citizen_guidance.temporary_advice}
                      </p>
                    </div>

                    <div className="bg-[#09090b]/80 p-3 rounded border border-emerald-500/10 text-emerald-400 text-xs font-sans font-semibold italic text-center w-full sm:w-auto">
                      {analysisResult.citizen_guidance.status_message}
                    </div>
                  </div>

                </div>
              )}

            </div>
          </div>
        </section>

      </main>

      {/* Corporate Municipal Footer */}
      <footer className="bg-[#09090b] border-t border-white/10 text-white/40 px-6 py-6 text-center text-xs font-mono mt-12 space-y-2">
        <p>© 2026 CityPulse AI Dashboard • Department of Cooperative Governance and Traditional Affairs (CoGTA) Coordinated</p>
        <p className="text-[10px] text-white/30">Secure Municipal Gateway • Authorized Field Maintenance Personnel Dispatch Engine only</p>
      </footer>

    </div>
  );
}
