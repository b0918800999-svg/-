import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Sparkles, 
  Upload, 
  Play, 
  Timer, 
  RotateCcw, 
  Home, 
  Heart, 
  CheckCircle2, 
  Image as ImageIcon,
  Check,
  Trash2,
  HelpCircle
} from 'lucide-react';

// Import our beautifully generated illustrative theme presets
import rainbowJiaping from './assets/images/rainbow_jiaping_1780842207547.png';
import cuteFlowers from './assets/images/cute_flowers_1780842224724.png';
import travelScenery from './assets/images/travel_scenery_1780842239453.png';
import chibiCharacter from './assets/images/chibi_character_1780842256156.png';
import heartIllustration from './assets/images/heart_illustration_1780842273875.png';
import starrySky from './assets/images/starry_sky_1780842288533.png';

interface PuzzlePiece {
  id: number;          // Original identifier
  correctIndex: number; // Correct position index in grid
}

interface PresetImage {
  id: string;
  name: string;
  url: string;
  emoji: string;
}

interface DifficultyOption {
  label: string;
  size: number;
  badge: string;
  desc: string;
  color: string;
}

const PRESET_IMAGES: PresetImage[] = [
  { id: 'rainbow_jiaping', name: '彩虹佳萍', url: rainbowJiaping, emoji: '🌈' },
  { id: 'cute_flowers', name: '可愛花朵', url: cuteFlowers, emoji: '🌸' },
  { id: 'travel_scenery', name: '旅行風景', url: travelScenery, emoji: '🎈' },
  { id: 'chibi_character', name: 'Q版人物', url: chibiCharacter, emoji: '🐶' },
  { id: 'heart_illustration', name: '愛心插畫', url: heartIllustration, emoji: '💖' },
  { id: 'starry_sky', name: '夢幻星空', url: starrySky, emoji: '🌙' },
];

const DIFFICULTY_OPTIONS: DifficultyOption[] = [
  { label: '新手', size: 4, badge: '🌸', desc: '4×4 拼圖 (16片)', color: 'from-emerald-400 to-green-500' },
  { label: '普通', size: 5, badge: '🦄', desc: '5×5 拼圖 (25片)', color: 'from-blue-400 to-indigo-500' },
  { label: '困難', size: 6, badge: '🔥', desc: '6×6 拼圖 (36片)', color: 'from-orange-400 to-rose-500' },
  { label: '魔王', size: 8, badge: '💀', desc: '8×8 拼圖 (64片)', color: 'from-purple-500 to-fuchsia-600' },
];

export default function App() {
  // Game states
  const [gameState, setGameState] = useState<'home' | 'playing' | 'completed'>('home');
  const [activeTab, setActiveTab] = useState<'gallery' | 'upload'>('gallery');
  const [gridSize, setGridSize] = useState<number>(4); // Default to beginner 4x4
  
  // Image states
  const [customImages, setCustomImages] = useState<string[]>([]);
  const [selectedImage, setSelectedImage] = useState<string>(rainbowJiaping);
  
  // Playing states
  const [pieces, setPieces] = useState<PuzzlePiece[]>([]);
  const [timer, setTimer] = useState<number>(0);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [selectedCellIndex, setSelectedCellIndex] = useState<number | null>(null);
  const [touchStartIndex, setTouchStartIndex] = useState<number | null>(null);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  
  // Best times dict: key is gridSize (4, 5, 6, 8)
  const [bestTimes, setBestTimes] = useState<Record<number, number>>({});

  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load saved state on mount
  useEffect(() => {
    try {
      // Load custom multi image album list
      const savedCustomList = localStorage.getItem('jiaping_rainbow_custom_list_pro');
      if (savedCustomList) {
        const parsed = JSON.parse(savedCustomList);
        if (Array.isArray(parsed)) {
          setCustomImages(parsed);
        }
      }

      // Load active selection
      const savedSelected = localStorage.getItem('jiaping_rainbow_selected_image_pro');
      if (savedSelected) {
        setSelectedImage(savedSelected);
        if (savedSelected.startsWith('data:')) {
          setActiveTab('upload');
        } else {
          setActiveTab('gallery');
        }
      } else {
        setSelectedImage(rainbowJiaping);
      }
      
      // Load last grid difficulty option
      const savedGridSize = localStorage.getItem('jiaping_rainbow_selected_grid_size');
      if (savedGridSize) {
        setGridSize(parseInt(savedGridSize, 10));
      }

      // Load best times dictionary
      const savedBest = localStorage.getItem('jiaping_rainbow_best_times_pro');
      if (savedBest) {
        setBestTimes(JSON.parse(savedBest));
      }
    } catch (e) {
      console.warn('Failed to load from localStorage:', e);
    }
  }, []);

  // Timer loop
  useEffect(() => {
    if (gameState === 'playing') {
      timerRef.current = setInterval(() => {
        setTimer((prev) => prev + 1);
      }, 1000);
    } else {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [gameState]);

  // Image square cropper & format optimizer
  const processImageFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      if (e.target?.result && typeof e.target.result === 'string') {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          // Perfect balanced size for crystal fidelity & high density packing in localStorage
          const maxDimension = 450; 
          canvas.width = maxDimension;
          canvas.height = maxDimension;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            const side = Math.min(img.width, img.height);
            const sx = (img.width - side) / 2;
            const sy = (img.height - side) / 2;
            ctx.drawImage(img, sx, sy, side, side, 0, 0, maxDimension, maxDimension);
            try {
              const base64Url = canvas.toDataURL('image/jpeg', 0.82);
              
              setCustomImages((prev) => {
                const filtered = prev.filter(item => item !== base64Url);
                // Keep up to 30 custom images Safely
                const updated = [base64Url, ...filtered].slice(0, 30);
                localStorage.setItem('jiaping_rainbow_custom_list_pro', JSON.stringify(updated));
                return updated;
              });

              setSelectedImage(base64Url);
              localStorage.setItem('jiaping_rainbow_selected_image_pro', base64Url);
            } catch (err) {
              console.error('Canvas processing failed:', err);
              const original = e.target?.result as string;
              
              setCustomImages((prev) => {
                const filtered = prev.filter(item => item !== original);
                const updated = [original, ...filtered].slice(0, 30);
                localStorage.setItem('jiaping_rainbow_custom_list_pro', JSON.stringify(updated));
                return updated;
              });
              
              setSelectedImage(original);
              localStorage.setItem('jiaping_rainbow_selected_image_pro', original);
            }
          } else {
            const original = e.target?.result as string;
            setCustomImages((prev) => {
              const filtered = prev.filter(item => item !== original);
              const updated = [original, ...filtered].slice(0, 30);
              localStorage.setItem('jiaping_rainbow_custom_list_pro', JSON.stringify(updated));
              return updated;
            });
            setSelectedImage(original);
            localStorage.setItem('jiaping_rainbow_selected_image_pro', original);
          }
        };
        img.src = e.target.result;
      }
    };
    reader.readAsDataURL(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processImageFile(e.target.files[0]);
    }
  };

  const handleDragOverArea = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeaveArea = () => {
    setIsDragging(false);
  };

  const handleDropArea = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processImageFile(e.dataTransfer.files[0]);
    }
  };

  const handleStartGame = () => {
    if (!selectedImage) return;

    // Generate puzzle pieces in solved state (correct indices 0 to gridSize^2 - 1)
    const basePieces = Array.from({ length: gridSize * gridSize }, (_, i) => ({
      id: i,
      correctIndex: i,
    }));

    // Fisher-Yates Shuffle
    let shuffled = [...basePieces];
    let isSame = true;
    let attempts = 0;

    // Shuffle until they are guaranteed randomized and not already solved
    while (isSame && attempts < 100) {
      for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
      }
      isSame = shuffled.every((p, idx) => p.correctIndex === idx);
      attempts++;
    }

    setPieces(shuffled);
    setTimer(0);
    setSelectedCellIndex(null);
    setGameState('playing');
  };

  const handleSwap = (idxA: number, idxB: number) => {
    const updated = [...pieces];
    const temp = updated[idxA];
    updated[idxA] = updated[idxB];
    updated[idxB] = temp;
    setPieces(updated);

    // Verify if puzzle is fully solved (every piece correctIndex equals current placement position idx)
    const solved = updated.every((p, idx) => p.correctIndex === idx);
    if (solved) {
      setGameState('completed');
      
      // Update best time for the currently selected difficulty
      const currentBest = bestTimes[gridSize];
      if (currentBest === undefined || currentBest === null || timer < currentBest) {
        const updatedBests = { ...bestTimes, [gridSize]: timer };
        setBestTimes(updatedBests);
        localStorage.setItem('jiaping_rainbow_best_times_pro', JSON.stringify(updatedBests));
      }
    }
  };

  // Drag and drop events for Desktop
  const handleDragStart = (e: React.DragEvent, index: number) => {
    e.dataTransfer.setData('text/plain', index.toString());
    setDraggedIndex(index);
  };

  const handleDragOverPiece = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDropPiece = (e: React.DragEvent, targetIndex: number) => {
    e.preventDefault();
    const sourceStr = e.dataTransfer.getData('text/plain');
    if (sourceStr !== '') {
      const sourceIndex = parseInt(sourceStr, 10);
      if (sourceIndex !== targetIndex) {
        handleSwap(sourceIndex, targetIndex);
      }
    }
    setDraggedIndex(null);
  };

  const handleDragEnd = () => {
    setDraggedIndex(null);
  };

  // Touch support for high-precision mobile dragging
  const handleTouchStart = (index: number) => {
    setTouchStartIndex(index);
  };

  const handleTouchEnd = (e: React.TouchEvent, sourceIndex: number) => {
    const touch = e.changedTouches[0];
    if (!touch) return;
    const element = document.elementFromPoint(touch.clientX, touch.clientY);
    if (element) {
      const parentBlock = element.closest('[data-grid-idx]');
      if (parentBlock) {
        const targetIndex = parseInt(parentBlock.getAttribute('data-grid-idx') || '', 10);
        if (!isNaN(targetIndex) && targetIndex !== sourceIndex) {
          handleSwap(sourceIndex, targetIndex);
        }
      }
    }
    setTouchStartIndex(null);
  };

  // Click & Tap selection fallback
  const handleCellClick = (index: number) => {
    if (selectedCellIndex === null) {
      setSelectedCellIndex(index);
    } else {
      if (selectedCellIndex !== index) {
        handleSwap(selectedCellIndex, index);
      }
      setSelectedCellIndex(null);
    }
  };

  // Switch presets/custom images selection
  const handleSelectPreset = (url: string) => {
    setSelectedImage(url);
    localStorage.setItem('jiaping_rainbow_selected_image_pro', url);
  };

  const handleSelectCustomImage = (url: string) => {
    setSelectedImage(url);
    localStorage.setItem('jiaping_rainbow_selected_image_pro', url);
  };

  const handleSelectGridSize = (size: number) => {
    setGridSize(size);
    localStorage.setItem('jiaping_rainbow_selected_grid_size', size.toString());
  };

  // Delete customized image from album
  const handleDeleteCustomImage = (urlToDelete: string, e: React.MouseEvent) => {
    e.stopPropagation(); // Stop selection action trigger
    
    if (!window.confirm('確定要從您的圖庫刪除這張照片嗎？')) {
      return;
    }

    setCustomImages((prev) => {
      const updated = prev.filter(img => img !== urlToDelete);
      localStorage.setItem('jiaping_rainbow_custom_list_pro', JSON.stringify(updated));
      return updated;
    });

    if (selectedImage === urlToDelete) {
      const fallback = rainbowJiaping;
      setSelectedImage(fallback);
      localStorage.setItem('jiaping_rainbow_selected_image_pro', fallback);
    }
  };

  const formatTime = (seconds: number) => {
    const min = Math.floor(seconds / 60);
    const sec = seconds % 60;
    return `${min.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`;
  };

  // Current difficulty details
  const activeDifficulty = DIFFICULTY_OPTIONS.find(d => d.size === gridSize) || DIFFICULTY_OPTIONS[0];

  return (
    <div className="min-h-screen bg-gradient-to-br from-rose-50 via-pink-50 to-indigo-50 text-zinc-800 flex flex-col justify-between items-center py-6 px-4 font-sans antialiased overflow-x-hidden selection:bg-pink-100">
      
      {/* Decorative Background Icons */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden opacity-30 z-0">
        <div className="absolute top-12 left-10 text-4xl animate-bounce" style={{ animationDuration: '4s' }}>☁️</div>
        <div className="absolute top-40 right-12 text-3xl animate-bounce" style={{ animationDuration: '6s' }}>⭐</div>
        <div className="absolute bottom-24 left-16 text-4xl animate-pulse">🌈</div>
        <div className="absolute bottom-40 right-20 text-3xl animate-bounce" style={{ animationDuration: '5s' }}>💖</div>
      </div>

      {/* Main App Container */}
      <div className="w-full max-w-md bg-white/80 backdrop-blur-md rounded-3xl p-5 sm:p-6 shadow-xl border-4 border-pink-100/90 flex flex-col gap-4 relative z-10">
        
        {/* Title and Badge Header */}
        <div className="text-center flex flex-col items-center">
          <div className="inline-flex items-center gap-1 bg-gradient-to-r from-pink-500 via-amber-400 to-purple-500 bg-clip-text text-transparent drop-shadow-sm font-extrabold text-2xl sm:text-3xl font-sans tracking-tight">
            <span>佳萍彩虹拼圖 Pro</span>
            <Sparkles className="w-5 h-5 text-amber-400 fill-current animate-pulse" />
          </div>
          <p className="text-[11px] text-zinc-500 font-bold mt-1 tracking-wider bg-pink-50/70 border border-pink-100/60 rounded-full px-3 py-0.5">
            ✨ 精選圖庫 & 記憶相簿 ‧ 腦力趣味挑戰 ✨
          </p>
        </div>

        {/* Content Screens */}
        <AnimatePresence mode="wait">
          {gameState === 'home' && (
            <motion.div
              key="home"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.25 }}
              className="flex flex-col gap-4"
            >
              {/* Cute Album/Gallery Tab Swapper */}
              <div className="grid grid-cols-2 p-1 bg-pink-100/50 rounded-2xl border border-pink-100/50">
                <button
                  type="button"
                  onClick={() => setActiveTab('gallery')}
                  className={`py-2 text-xs font-black rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                    activeTab === 'gallery'
                      ? 'bg-gradient-to-r from-pink-400 to-rose-400 text-white shadow-xs'
                      : 'text-zinc-600 hover:text-pink-500'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>精選圖庫</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('upload')}
                  className={`py-2 text-xs font-black rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer relative ${
                    activeTab === 'upload'
                      ? 'bg-gradient-to-r from-pink-400 to-rose-400 text-white shadow-xs'
                      : 'text-zinc-600 hover:text-pink-500'
                  }`}
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>我的相簿</span>
                  {customImages.length > 0 && (
                    <span className="absolute -top-1 -right-1 bg-rose-500 text-white text-[9px] font-black w-4 h-4 rounded-full flex items-center justify-center border border-white">
                      {customImages.length}
                    </span>
                  )}
                </button>
              </div>

              {/* Tab views */}
              <div className="min-h-[220px]">
                {activeTab === 'gallery' ? (
                  <div className="grid grid-cols-3 gap-2.5">
                    {PRESET_IMAGES.map((preset) => {
                      const isSelected = selectedImage === preset.url;
                      return (
                        <button
                          type="button"
                          key={preset.id}
                          onClick={() => handleSelectPreset(preset.url)}
                          className={`relative aspect-square rounded-2xl overflow-hidden cursor-pointer group transition-all duration-200 border-3 text-left ${
                            isSelected 
                              ? 'border-pink-500 ring-3 ring-pink-100 scale-98 shadow-sm z-10' 
                              : 'border-white hover:border-pink-200 hover:scale-101 shadow-xs'
                          }`}
                        >
                          <img 
                            src={preset.url} 
                            alt={preset.name} 
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover transition-transform group-hover:scale-105"
                          />
                          <div className="absolute inset-x-0 bottom-0 bg-black/60 backdrop-blur-sm py-1 px-1 text-[9px] text-center text-white font-black truncate">
                            {preset.emoji} {preset.name}
                          </div>
                          
                          {/* Selection Tick */}
                          {isSelected && (
                            <div className="absolute top-1 right-1 bg-pink-500 text-white p-0.5 rounded-full shadow-xs animate-scale">
                              <Check className="w-2.5 h-2.5 stroke-[4]" />
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="flex flex-col gap-4">
                    {/* File Drop Upload Box */}
                    <div
                      onDragOver={handleDragOverArea}
                      onDragLeave={handleDragLeaveArea}
                      onDrop={handleDropArea}
                      onClick={() => fileInputRef.current?.click()}
                      className={`border-4 border-dashed rounded-3xl p-4 flex flex-col items-center justify-center text-center cursor-pointer transition-all ${
                        isDragging 
                          ? 'border-pink-400 bg-pink-100/40 scale-101' 
                          : 'border-pink-200 bg-rose-50/20 hover:border-pink-300 hover:bg-rose-50/40'
                      }`}
                    >
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleFileChange}
                        className="hidden"
                      />

                      <div className="flex flex-col items-center gap-1.5 py-2">
                        <div className="p-2 bg-pink-100/80 rounded-full text-pink-500 animate-bounce">
                          <Upload className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="text-xs font-black text-zinc-700">點擊或者拖曳上傳照片</p>
                          <p className="text-[10px] text-zinc-400 mt-0.5">照片會自動裁切並保存至您的圖庫 (最多可存30張)</p>
                        </div>
                      </div>
                    </div>

                    {/* Infinite custom upload thumbnails with preservation/no-overwrites */}
                    <div className="flex flex-col gap-2">
                      <div className="flex justify-between items-center text-xs font-black text-pink-600 border-b border-pink-100 pb-1 px-1">
                        <span>📸 自訂圖庫 ({customImages.length}/30)</span>
                        <span className="text-[10px] text-zinc-400 font-bold">點選縮圖即可拼圖</span>
                      </div>

                      {customImages.length > 0 ? (
                        <div className="grid grid-cols-4 gap-2 max-h-[190px] overflow-y-auto pr-1">
                          {customImages.map((image, index) => {
                            const isSelected = selectedImage === image;
                            return (
                              <div
                                key={`custom-${index}`}
                                onClick={() => handleSelectCustomImage(image)}
                                className={`relative aspect-square rounded-xl overflow-hidden cursor-pointer group transition-all duration-200 border-3 ${
                                  isSelected 
                                    ? 'border-pink-500 ring-2 ring-pink-100 shadow-sm z-10' 
                                    : 'border-zinc-100 hover:border-pink-200 hover:scale-103'
                                }`}
                              >
                                <img 
                                  src={image} 
                                  alt={`自訂照片 ${index + 1}`} 
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover"
                                />

                                {/* Delete button overlay */}
                                <button
                                  type="button"
                                  onClick={(e) => handleDeleteCustomImage(image, e)}
                                  className="absolute top-1 right-1 bg-red-500/90 hover:bg-red-600 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity duration-150 shadow-xs flex items-center justify-center z-10"
                                  title="刪除此相片"
                                >
                                  <Trash2 className="w-2.5 h-2.5 stroke-[3]" />
                                </button>

                                {/* Active mark indicator */}
                                {isSelected && (
                                  <div className="absolute bottom-1 right-1 bg-pink-500 text-white p-0.5 rounded-full shadow-xs">
                                    <Check className="w-2.5 h-2.5 stroke-[4]" />
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="py-6 text-center bg-zinc-50 border border-dashed border-zinc-200 rounded-2xl flex flex-col items-center justify-center gap-1.5">
                          <ImageIcon className="w-6 h-6 text-zinc-300" />
                          <p className="text-[11px] text-zinc-400 font-extrabold font-sans">我的圖庫目前尚無照片 ✨</p>
                          <p className="text-[9px] text-zinc-400/80">在上方拖曳上傳多張照片，可以保存且不會被覆蓋喔！</p>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Difficulty Level Buttons Selector */}
              <div className="flex flex-col gap-1.5 bg-rose-50/50 border border-pink-100 rounded-2xl p-3">
                <span className="text-xs font-black text-pink-600 flex items-center gap-1 px-0.5 mb-1">
                  💡 <span>選擇拼圖難度級別：</span>
                </span>
                
                <div className="grid grid-cols-2 gap-2">
                  {DIFFICULTY_OPTIONS.map((opt) => {
                    const isSelected = gridSize === opt.size;
                    return (
                      <button
                        type="button"
                        key={opt.size}
                        onClick={() => handleSelectGridSize(opt.size)}
                        className={`p-2.5 rounded-xl border text-left cursor-pointer transition-all ${
                          isSelected
                            ? 'bg-gradient-to-r from-pink-500 to-rose-400 text-white border-transparent shadow-xs scale-102 ring-2 ring-pink-200'
                            : 'bg-white hover:bg-pink-50/50 text-zinc-700 border-pink-100 hover:border-pink-200'
                        }`}
                      >
                        <div className="flex items-center gap-1">
                          <span className="text-xs">{opt.badge}</span>
                          <span className="text-xs font-black">{opt.label}</span>
                        </div>
                        <div className={`text-[10px] mt-0.5 font-bold ${isSelected ? 'text-pink-100' : 'text-zinc-400'}`}>
                          {opt.desc}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Dynamic Chosen Preview State */}
              <div className="bg-white/90 border border-pink-100 rounded-2xl p-2.5 flex items-center gap-3 shadow-xs">
                <div className="w-12 h-12 rounded-lg overflow-hidden border border-pink-100 bg-zinc-50 shrink-0">
                  <img 
                    src={selectedImage} 
                    alt="目前預備" 
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover animate-scale"
                    key={selectedImage}
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[10px] text-zinc-400 font-extrabold flex items-center gap-1">
                    <CheckCircle2 className="w-3 text-emerald-500 fill-current" />
                    <span>預備挑戰：將拆分為 {gridSize}×{gridSize} ({gridSize * gridSize}片)</span>
                  </p>
                  <p className="text-xs font-black text-pink-600 truncate">
                    {PRESET_IMAGES.find(p => p.url === selectedImage)?.name || '📸 自訂相簿圖庫照片'}
                  </p>
                </div>
              </div>

              {/* Start Game Action */}
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleStartGame}
                className="w-full py-4 rounded-2xl bg-gradient-to-r from-pink-500 via-rose-500 to-purple-500 text-white font-extrabold text-md tracking-wider shadow-lg hover:shadow-xl transition-all flex items-center justify-center gap-2 cursor-pointer border-b-4 border-purple-700/30"
              >
                <Play className="w-5 h-5 fill-current text-white" />
                <span>切片打亂 ‧ 進入挑戰</span>
              </motion.button>

              {/* Level-specific record indicator */}
              {bestTimes[gridSize] !== undefined && (
                <div className="bg-gradient-to-r from-amber-50 to-orange-50 rounded-2xl p-2.5 border border-amber-100 text-center flex items-center justify-center gap-1.5 shadow-sm">
                  <span className="text-sm">🏆</span>
                  <span className="text-[11px] font-bold text-amber-700">{activeDifficulty.label} ({gridSize}×{gridSize}) 最佳還原時間：</span>
                  <span className="font-mono text-xs font-extrabold text-orange-600 bg-white/90 px-2 py-0.5 rounded-md border border-orange-100">
                    {formatTime(bestTimes[gridSize])}
                  </span>
                </div>
              )}
            </motion.div>
          )}

          {gameState === 'playing' && selectedImage && (
            <motion.div
              key="playing"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.2 }}
              className="flex flex-col gap-4 items-center w-full"
            >
              {/* Gameplay Timer/Level Header */}
              <div className="w-full flex justify-between items-center bg-pink-50/70 border border-pink-100/60 rounded-2xl px-4 py-2">
                <div className="flex items-center gap-1.5">
                  <span className="text-base">{activeDifficulty.badge}</span>
                  <span className="text-xs font-black text-zinc-700">
                    {activeDifficulty.label} {gridSize}×{gridSize} 挑戰中
                  </span>
                </div>
                <div className="flex items-center gap-1 bg-white px-3 py-1 rounded-full border border-pink-100/80 shadow-xs">
                  <Timer className="w-3.5 h-3.5 text-pink-500" />
                  <span className="font-mono text-sm font-extrabold text-zinc-700">
                    {formatTime(timer)}
                  </span>
                </div>
              </div>

              {/* Pure Graphic Grid-Based Board (Strict constraints: no numbers or numbers helper hint) */}
              <div 
                className="w-full aspect-square bg-pink-100/60 rounded-3xl p-2 shadow-inner border-2 border-pink-100/70 grid gap-1 overflow-hidden"
                style={{
                  gridTemplateColumns: `repeat(${gridSize}, minmax(0, 1fr))`,
                  gridTemplateRows: `repeat(${gridSize}, minmax(0, 1fr))`,
                }}
              >
                {pieces.map((piece, idx) => {
                  const isSelected = selectedCellIndex === idx;
                  
                  // Calculate slicing piece clipping background positions dynamically based on correctIndex inside a gridSize layout
                  const col = piece.correctIndex % gridSize;
                  const row = Math.floor(piece.correctIndex / gridSize);
                  
                  // Percentage coordinates of top-left slice corner
                  const bgX = gridSize > 1 ? (col / (gridSize - 1)) * 100 : 0;
                  const bgY = gridSize > 1 ? (row / (gridSize - 1)) * 100 : 0;

                  return (
                    <div
                      key={piece.id}
                      data-grid-idx={idx}
                      draggable={true}
                      onDragStart={(e) => handleDragStart(e, idx)}
                      onDragOver={handleDragOverPiece}
                      onDragEnter={(e) => e.preventDefault()}
                      onDrop={(e) => handleDropPiece(e, idx)}
                      onDragEnd={handleDragEnd}
                      onTouchStart={() => handleTouchStart(idx)}
                      onTouchEnd={(e) => handleTouchEnd(e, idx)}
                      onClick={() => handleCellClick(idx)}
                      className={`relative w-full h-full cursor-grab active:cursor-grabbing rounded-lg overflow-hidden transition-all duration-200 select-none ${
                        isSelected 
                          ? 'ring-4 ring-pink-500 scale-95 shadow-md z-20' 
                          : 'hover:brightness-105 active:scale-98'
                      }`}
                      style={{
                        backgroundImage: `url(${selectedImage})`,
                        backgroundSize: `${gridSize * 100}% ${gridSize * 100}%`,
                        backgroundPosition: `${bgX}% ${bgY}%`,
                        backgroundRepeat: 'no-repeat',
                      }}
                    />
                  );
                })}
              </div>

              {/* pure visual reminder help */}
              <div className="text-[11px] text-zinc-500 font-bold leading-relaxed text-center bg-zinc-50/70 border border-zinc-100 p-2.5 rounded-xl w-full">
                💡 <span className="text-pink-600">無數字提示：</span>
                <br />
                請仔細對照下方的「參考原圖」各位置，拖曳對調兩張拼圖來復原整張大圖！
              </div>

              {/* Controls & Mini Original Image Reference thumbnail */}
              <div className="w-full grid grid-cols-2 gap-3 mt-1">
                {/* Visual reference guide */}
                <div className="bg-white border border-pink-100 rounded-2xl p-2.5 flex flex-col justify-center items-center text-center gap-1 shadow-xs">
                  <span className="text-[10px] text-zinc-400 font-extrabold">對照參考圖</span>
                  <div className="w-16 h-16 rounded-lg overflow-hidden border border-pink-100 shadow-xs">
                    <img 
                      src={selectedImage} 
                      alt="完整原圖" 
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>

                {/* Sub buttons */}
                <div className="flex flex-col gap-2 justify-center">
                  <button
                    onClick={handleStartGame}
                    className="py-2 px-3 rounded-xl bg-pink-100 hover:bg-pink-200 text-pink-600 text-[11px] font-black transition-colors flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>重新打亂</span>
                  </button>
                  <button
                    onClick={() => setGameState('home')}
                    className="py-2 px-3 rounded-xl bg-zinc-100 hover:bg-zinc-200 text-zinc-600 text-[11px] font-black transition-colors flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Home className="w-3.5 h-3.5" />
                    <span>退出返回</span>
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {gameState === 'completed' && (
            <motion.div
              key="completed"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.25 }}
              className="flex flex-col items-center text-center gap-4 py-3"
            >
              {/* Celeb visual icon */}
              <div className="text-5xl animate-bounce">🏆</div>

              <div>
                <h3 className="text-xl font-black text-pink-600 flex items-center justify-center gap-1">
                  <span>恭喜過關！真的好厲害！</span>
                  <Heart className="w-5 h-5 text-pink-500 fill-current" />
                </h3>
                <p className="text-xs text-zinc-500 mt-1">您在完全沒有任何數字提示下，憑藉超強圖形辨識還原了照片！</p>
              </div>

              {/* Complete Polaroid */}
              <div className="relative w-44 aspect-square rounded-2xl overflow-hidden shadow-lg border-6 border-white bg-zinc-50 my-1 flex items-center justify-center">
                <img 
                  src={selectedImage || ''} 
                  alt="完成照片" 
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute top-2 left-2 bg-emerald-500 text-white text-[10px] px-2 py-0.5 font-bold rounded-full flex items-center gap-1 shadow-md">
                  <span>✨ 挑戰成功</span>
                </div>
              </div>

              {/* Record times stats of particular difficulty */}
              <div className="w-full bg-pink-50/70 border border-pink-100/60 rounded-2xl p-4 flex flex-col gap-2">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-zinc-500 font-bold">難度級別：</span>
                  <p className="font-extrabold text-pink-600">
                    {activeDifficulty.badge} {activeDifficulty.label} ({gridSize}×{gridSize})
                  </p>
                </div>
                <div className="flex justify-between items-center text-xs border-t border-dashed border-pink-200/50 pt-2">
                  <span className="text-zinc-500 font-bold">本次過關時間：</span>
                  <span className="font-mono font-extrabold text-sm text-pink-600 bg-white px-3 py-0.5 rounded-full border border-pink-100">
                    {formatTime(timer)}
                  </span>
                </div>
                {bestTimes[gridSize] !== undefined && (
                  <div className="flex justify-between items-center text-xs border-t border-dashed border-pink-200/50 pt-2">
                    <span className="text-amber-700 font-bold">👑 我的最佳紀錄：</span>
                    <span className="font-mono font-extrabold text-sm text-amber-600 bg-white px-3 py-0.5 rounded-full border border-amber-100">
                      {formatTime(bestTimes[gridSize])}
                    </span>
                  </div>
                )}
              </div>

              {/* Post game actions buttons */}
              <div className="w-full flex gap-3 mt-2">
                <button
                  onClick={handleStartGame}
                  className="flex-1 py-3 rounded-2xl bg-gradient-to-r from-pink-500 to-rose-400 text-white text-sm font-extrabold shadow-sm hover:shadow-md transition-colors cursor-pointer text-center"
                >
                  再玩一次 🔁
                </button>
                <button
                  onClick={() => setGameState('home')}
                  className="flex-1 py-3 rounded-2xl bg-zinc-100 hover:bg-zinc-200 text-zinc-700 text-sm font-extrabold transition-colors cursor-pointer text-center border-b-2 border-zinc-200"
                >
                  換張照片 🖼️
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

      </div>

      {/* Visual footer */}
      <footer className="mt-8 text-[11px] text-pink-400 font-bold select-none text-center relative z-10 bg-pink-50/60 border border-pink-100 rounded-full px-5 py-1 backdrop-blur-xs">
        🎀 《佳萍彩虹拼圖 Pro》 ‧ 伴你度過可愛的拼圖時光 🎀
      </footer>

    </div>
  );
}
