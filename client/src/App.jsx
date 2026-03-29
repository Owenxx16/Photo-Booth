import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';

const STORAGE_KEY = 'photo_booth_react_images_v1';
const SESSION_TOKEN_KEY = 'photo_booth_session_token_v1';
const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

const FILTER_PRESETS = {
  none: {
    label: 'Không',
    build: () => 'none',
  },
  mono: {
    label: 'Đen trắng',
    build: (intensity) => `grayscale(${(intensity / 100).toFixed(2)})`,
  },
  vintage: {
    label: 'Vintage',
    build: (intensity) => {
      const k = intensity / 100;
      return `sepia(${(0.35 + k * 0.65).toFixed(2)}) contrast(${(1 + 0.2 * k).toFixed(2)})`;
    },
  },
  vivid: {
    label: 'Tăng màu',
    build: (intensity) => {
      const k = intensity / 100;
      return `contrast(${(1 + 0.35 * k).toFixed(2)}) saturate(${(1 + 1.1 * k).toFixed(2)})`;
    },
  },
  cool: {
    label: 'Cool',
    build: (intensity) => `hue-rotate(${Math.round(intensity * 0.9)}deg)`,
  },
  dreamy: {
    label: 'Dreamy',
    build: (intensity) => {
      const k = intensity / 100;
      return `brightness(${(1 + 0.2 * k).toFixed(2)}) contrast(${(1 - 0.15 * k).toFixed(2)}) saturate(${(1 + 0.45 * k).toFixed(2)})`;
    },
  },
};

const FRAME_PRESETS = {
  classic: { label: 'Classic', glow: 'rgba(0, 0, 0, 0.28)' },
  soft: { label: 'Soft', glow: 'rgba(129, 140, 248, 0.42)' },
  neon: { label: 'Neon', glow: 'rgba(34, 211, 238, 0.65)' },
  minimal: { label: 'Minimal', glow: 'rgba(255, 255, 255, 0.18)' },
};

const TEMPLATE_CATEGORIES = [
  { id: 'all', label: '✨ Tất cả' },
  { id: 'trending', label: '🔥 Trending' },
  { id: 'cute', label: '🐱 Dễ thương' },
  { id: 'vintage', label: '📷 Vintage' },
  { id: 'minimal', label: '🤍 Tối giản' },
  { id: 'birthday', label: '🎂 Sinh nhật' },
  { id: 'seasonal', label: '🌸 Theo mùa' },
];

const FRAME_TEMPLATES = [
  {
    id: 'pastel-strip',
    name: 'Dải Pastel',
    category: 'trending',
    shots: 4,
    emojis: '✨',
    gradient: 'linear-gradient(135deg, #fbcfe8, #c4b5fd)',
    colors: ['#fbcfe8', '#c4b5fd'],
    frameColor: '#ffffff',
    framePreset: 'soft',
    filter: 'dreamy',
    filterStrength: 68,
  },
  {
    id: 'mint-fresh',
    name: 'Bạc Hà Tươi',
    category: 'cute',
    shots: 4,
    emojis: '🍃',
    gradient: 'linear-gradient(135deg, #a7f3d0, #99f6e4)',
    colors: ['#a7f3d0', '#99f6e4'],
    frameColor: '#ecfeff',
    framePreset: 'soft',
    filter: 'vivid',
    filterStrength: 62,
  },
  {
    id: 'film-roll',
    name: 'Cuộn Phim',
    category: 'vintage',
    shots: 4,
    emojis: '🎞️',
    gradient: 'linear-gradient(135deg, #334155, #0f172a)',
    colors: ['#334155', '#0f172a'],
    frameColor: '#e2e8f0',
    framePreset: 'classic',
    filter: 'vintage',
    filterStrength: 78,
  },
  {
    id: 'minimal-white',
    name: 'Trắng Tinh',
    category: 'minimal',
    shots: 3,
    emojis: '🤍',
    gradient: 'linear-gradient(135deg, #e2e8f0, #f8fafc)',
    colors: ['#e2e8f0', '#f8fafc'],
    frameColor: '#ffffff',
    framePreset: 'minimal',
    filter: 'none',
    filterStrength: 0,
  },
  {
    id: 'party-confetti',
    name: 'Tiệc Confetti',
    category: 'seasonal',
    shots: 4,
    emojis: '🎉',
    gradient: 'linear-gradient(135deg, #fda4af, #fcd34d)',
    colors: ['#fda4af', '#fcd34d'],
    frameColor: '#ffffff',
    framePreset: 'neon',
    filter: 'vivid',
    filterStrength: 70,
  },
  {
    id: 'lavender-dream',
    name: 'Mộng Oải Hương',
    category: 'trending',
    shots: 3,
    emojis: '💜',
    gradient: 'linear-gradient(135deg, #c4b5fd, #ddd6fe)',
    colors: ['#c4b5fd', '#ddd6fe'],
    frameColor: '#faf5ff',
    framePreset: 'soft',
    filter: 'cool',
    filterStrength: 46,
  },
  {
    id: 'peach-love',
    name: 'Đào Tình Yêu',
    category: 'cute',
    shots: 4,
    emojis: '💗',
    gradient: 'linear-gradient(135deg, #fda4af, #fecdd3)',
    colors: ['#fda4af', '#fecdd3'],
    frameColor: '#fff1f2',
    framePreset: 'soft',
    filter: 'dreamy',
    filterStrength: 64,
  },
  {
    id: 'cat-nap',
    name: 'Mèo Ngủ Trưa',
    category: 'cute',
    shots: 3,
    emojis: '🐱🐾',
    gradient: 'linear-gradient(135deg, #fde68a, #fbcfe8)',
    colors: ['#fde68a', '#fbcfe8'],
    frameColor: '#fff7ed',
    framePreset: 'classic',
    filter: 'dreamy',
    filterStrength: 52,
  },
  {
    id: 'bear-honey',
    name: 'Gấu Bông',
    category: 'cute',
    shots: 4,
    emojis: '🐻🍯',
    gradient: 'linear-gradient(135deg, #fdba74, #fcd34d)',
    colors: ['#fdba74', '#fcd34d'],
    frameColor: '#fffbeb',
    framePreset: 'soft',
    filter: 'vivid',
    filterStrength: 58,
  },
  {
    id: 'polaroid-moment',
    name: 'Ảnh Polaroid',
    category: 'minimal',
    shots: 4,
    emojis: '🧾',
    gradient: 'linear-gradient(135deg, #f8fafc, #e2e8f0)',
    colors: ['#f8fafc', '#e2e8f0'],
    frameColor: '#ffffff',
    framePreset: 'minimal',
    filter: 'none',
    filterStrength: 0,
  },
  {
    id: 'black-matte',
    name: 'Đen Mờ',
    category: 'minimal',
    shots: 4,
    emojis: '🖤',
    gradient: 'linear-gradient(135deg, #111827, #1f2937)',
    colors: ['#111827', '#1f2937'],
    frameColor: '#e5e7eb',
    framePreset: 'classic',
    filter: 'mono',
    filterStrength: 35,
  },
  {
    id: 'soft-pink',
    name: 'Hồng Nhẹ',
    category: 'minimal',
    shots: 3,
    emojis: '🎀',
    gradient: 'linear-gradient(135deg, #fce7f3, #fbcfe8)',
    colors: ['#fce7f3', '#fbcfe8'],
    frameColor: '#fff1f2',
    framePreset: 'soft',
    filter: 'dreamy',
    filterStrength: 40,
  },
  {
    id: 'birthday-cake',
    name: 'Tiệc Sinh Nhật',
    category: 'birthday',
    shots: 4,
    emojis: '🎂🎉',
    gradient: 'linear-gradient(135deg, #a78bfa, #f9a8d4)',
    colors: ['#a78bfa', '#f9a8d4'],
    frameColor: '#faf5ff',
    framePreset: 'neon',
    filter: 'vivid',
    filterStrength: 72,
  },
  {
    id: 'balloon-party',
    name: 'Bong Bóng Bay',
    category: 'birthday',
    shots: 4,
    emojis: '🎈🎈',
    gradient: 'linear-gradient(135deg, #93c5fd, #fda4af)',
    colors: ['#93c5fd', '#fda4af'],
    frameColor: '#eff6ff',
    framePreset: 'soft',
    filter: 'vivid',
    filterStrength: 66,
  },
  {
    id: 'christmas-night',
    name: 'Giáng Sinh',
    category: 'seasonal',
    shots: 4,
    emojis: '🎄⭐',
    gradient: 'linear-gradient(135deg, #134e4a, #16a34a)',
    colors: ['#134e4a', '#16a34a'],
    frameColor: '#ecfdf5',
    framePreset: 'neon',
    filter: 'vivid',
    filterStrength: 60,
  },
  {
    id: 'new-year',
    name: 'Chúc Mừng Năm Mới',
    category: 'seasonal',
    shots: 4,
    emojis: '🧧🌸',
    gradient: 'linear-gradient(135deg, #ef4444, #f59e0b)',
    colors: ['#ef4444', '#f59e0b'],
    frameColor: '#fffbeb',
    framePreset: 'classic',
    filter: 'vivid',
    filterStrength: 74,
  },
  {
    id: 'valentine',
    name: 'Tình Nhân',
    category: 'seasonal',
    shots: 4,
    emojis: '💝🌹',
    gradient: 'linear-gradient(135deg, #fb7185, #e879f9)',
    colors: ['#fb7185', '#e879f9'],
    frameColor: '#fff1f2',
    framePreset: 'soft',
    filter: 'dreamy',
    filterStrength: 68,
  },
  {
    id: 'retro-cinema',
    name: 'Rạp Chiếu Cũ',
    category: 'vintage',
    shots: 3,
    emojis: '📽️',
    gradient: 'linear-gradient(135deg, #78350f, #a16207)',
    colors: ['#78350f', '#a16207'],
    frameColor: '#fef3c7',
    framePreset: 'classic',
    filter: 'vintage',
    filterStrength: 82,
  },
  {
    id: 'instant-memory',
    name: 'Khoảnh Khắc',
    category: 'trending',
    shots: 3,
    emojis: '📸✨',
    gradient: 'linear-gradient(135deg, #60a5fa, #22d3ee)',
    colors: ['#60a5fa', '#22d3ee'],
    frameColor: '#eff6ff',
    framePreset: 'neon',
    filter: 'cool',
    filterStrength: 52,
  },
];

const STICKERS = ['✨', '💖', '🎉', '🌸', '🐱', '🎞️', '🤍', '📸', '🫶', '🧸', '🎂', '🌈', '⭐', '💐'];

function normalizeImageUrl(image) {
  if (!image || typeof image !== 'string') return '';
  if (image.startsWith('data:') || image.startsWith('blob:') || image.startsWith('http')) return image;
  const normalizedPath = image.startsWith('/') ? image : `/${image}`;
  if (API_BASE_URL && normalizedPath.startsWith('/uploads')) {
    return `${API_BASE_URL}${normalizedPath}`;
  }
  return normalizedPath;
}

function apiUrl(path) {
  if (!API_BASE_URL) return path;
  return `${API_BASE_URL}${path}`;
}

function parseCachedPhotos(raw) {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    if (parsed.length > 0 && typeof parsed[0] === 'string') {
      return parsed.map((item) => ({ image: normalizeImageUrl(item), createdAt: new Date().toISOString() }));
    }
    return parsed.map((item) => ({ ...item, image: normalizeImageUrl(item.image) }));
  } catch {
    return [];
  }
}

function buildFilter(filterKey, intensity) {
  const preset = FILTER_PRESETS[filterKey] || FILTER_PRESETS.none;
  return preset.build(intensity);
}

function drawRoundedRect(ctx, x, y, width, height, radius) {
  const r = Math.max(0, Math.min(radius, Math.floor(Math.min(width, height) / 2)));
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Không thể tải ảnh từ dữ liệu đã chụp.'));
    img.src = src;
  });
}

function drawImageCover(ctx, img, x, y, width, height) {
  const sourceRatio = img.width / img.height;
  const targetRatio = width / height;

  let sx = 0;
  let sy = 0;
  let sWidth = img.width;
  let sHeight = img.height;

  if (sourceRatio > targetRatio) {
    sWidth = img.height * targetRatio;
    sx = (img.width - sWidth) / 2;
  } else {
    sHeight = img.width / targetRatio;
    sy = (img.height - sHeight) / 2;
  }

  ctx.drawImage(img, sx, sy, sWidth, sHeight, x, y, width, height);
}

function drawPaperTexture(ctx, width, height) {
  const dots = Math.floor((width * height) / 1400);
  for (let i = 0; i < dots; i += 1) {
    const x = Math.random() * width;
    const y = Math.random() * height;
    const alpha = 0.02 + Math.random() * 0.045;
    const size = 0.6 + Math.random() * 1.6;
    ctx.fillStyle = `rgba(15, 23, 42, ${alpha.toFixed(3)})`;
    ctx.fillRect(x, y, size, size);
  }
}

async function composePhotoStrip(shots, template, options) {
  const loadedShots = await Promise.all(shots.map((src) => loadImage(src)));
  const frameCount = loadedShots.length;

  const outputFormat = options?.outputFormat || 'vertical';
  const stripLayout = outputFormat;
  const stripTitle = options?.stripTitle || template.name;
  const sticker = options?.sticker || template.emojis;
  const brandName = options?.brandName || 'Photo Booth Studio';
  const qrText = options?.qrText || window.location.href;

  let qrImg = null;
  try {
    const qrDataUrl = await QRCode.toDataURL(qrText, {
      margin: 1,
      width: 180,
      color: {
        dark: '#0f172a',
        light: '#ffffff',
      },
    });
    qrImg = await loadImage(qrDataUrl);
  } catch {
    qrImg = null;
  }

  const isGrid = stripLayout === 'grid';
  const stripWidth = isGrid ? 1200 : 900;
  const topPad = 110;
  const bottomPad = 170;
  const sidePad = isGrid ? 54 : 56;
  const gap = isGrid ? 24 : 28;

  const columns = isGrid ? (frameCount >= 6 ? 3 : 2) : 1;
  const rows = Math.ceil(frameCount / columns);
  const cellWidth = Math.floor((stripWidth - sidePad * 2 - gap * (columns - 1)) / columns);
  const cellHeight = isGrid ? Math.floor(cellWidth * 1.2) : 1040;
  const stripHeight = topPad + bottomPad + rows * cellHeight + (rows - 1) * gap;

  const canvas = document.createElement('canvas');
  canvas.width = stripWidth;
  canvas.height = stripHeight;
  const ctx = canvas.getContext('2d');

  const [startColor, endColor] = template.colors || ['#e2e8f0', '#f8fafc'];
  const gradient = ctx.createLinearGradient(0, 0, stripWidth, stripHeight);
  gradient.addColorStop(0, startColor);
  gradient.addColorStop(1, endColor);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, stripWidth, stripHeight);

  drawPaperTexture(ctx, stripWidth, stripHeight);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
  ctx.fillRect(18, 18, stripWidth - 36, stripHeight - 36);

  loadedShots.forEach((img, index) => {
    const row = Math.floor(index / columns);
    const col = index % columns;
    const x = sidePad + col * (cellWidth + gap);
    const y = topPad + row * (cellHeight + gap);
    const radius = 36;

    ctx.save();
    drawRoundedRect(ctx, x, y, cellWidth, cellHeight, radius);
    ctx.clip();
    drawImageCover(ctx, img, x, y, cellWidth, cellHeight);
    ctx.restore();

    ctx.save();
    ctx.lineWidth = 10;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
    drawRoundedRect(ctx, x, y, cellWidth, cellHeight, radius);
    ctx.stroke();
    ctx.restore();
  });

  ctx.fillStyle = 'rgba(15, 23, 42, 0.74)';
  ctx.font = '700 42px Inter, Segoe UI, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${stripTitle} ${sticker}`, stripWidth / 2, 56);

  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
  ctx.beginPath();
  ctx.arc(56, 56, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '700 18px Inter, Segoe UI, sans-serif';
  const initials = brandName
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
  ctx.fillText(initials || 'PB', 44, 62);

  ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
  ctx.font = '600 24px Inter, Segoe UI, sans-serif';
  ctx.fillText(brandName, 92, 64);

  ctx.font = '500 30px Inter, Segoe UI, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(
    `${frameCount} picks · ${stripLayout === 'grid' ? 'grid' : 'vertical'} · ${new Date().toLocaleString('vi-VN')}`,
    stripWidth / 2,
    stripHeight - 44
  );

  if (qrImg) {
    const qrSize = 132;
    const qrX = stripWidth - qrSize - 38;
    const qrY = stripHeight - qrSize - 34;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(qrX - 10, qrY - 10, qrSize + 20, qrSize + 20);
    ctx.drawImage(qrImg, qrX, qrY, qrSize, qrSize);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.font = '600 16px Inter, Segoe UI, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('QR Download', qrX + qrSize, qrY - 14);
  }

  return canvas.toDataURL('image/jpeg', 0.95);
}

function App() {
  const SESSION_TARGET = 10;
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const flashTimerRef = useRef(null);
  const audioContextRef = useRef(null);
  const autoControlRef = useRef({ running: false, paused: false, stopped: false });

  const [filter, setFilter] = useState('none');
  const [filterStrength, setFilterStrength] = useState(70);
  const [timer, setTimer] = useState(10);
  const [countdown, setCountdown] = useState(null);
  const [countdownLabel, setCountdownLabel] = useState('Ready');
  const [photos, setPhotos] = useState([]);
  const [stream, setStream] = useState(null);
  const [usingFrontCamera, setUsingFrontCamera] = useState(true);
  const [serverStatus, setServerStatus] = useState('Đang kiểm tra server...');
  const [framePreset, setFramePreset] = useState('classic');
  const [frameColor, setFrameColor] = useState('#f8fafc');
  const [frameSize, setFrameSize] = useState(12);
  const [frameRadius, setFrameRadius] = useState(22);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedTemplateId, setSelectedTemplateId] = useState(FRAME_TEMPLATES[0].id);
  const [currentStripShots, setCurrentStripShots] = useState([]);
  const [selectedShotIndexes, setSelectedShotIndexes] = useState([]);
  const [shotOrder, setShotOrder] = useState([]);
  const [draggingShotIndex, setDraggingShotIndex] = useState(null);
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [isComposingStrip, setIsComposingStrip] = useState(false);
  const [isAutoMode, setIsAutoMode] = useState(true);
  const [autoDelayMs, setAutoDelayMs] = useState(10000);
  const [isAutoCapturing, setIsAutoCapturing] = useState(false);
  const [isAutoPaused, setIsAutoPaused] = useState(false);
  const [outputFormat, setOutputFormat] = useState('vertical');
  const [pickCount, setPickCount] = useState(4);
  const [stripTitle, setStripTitle] = useState('Photo Booth Studio');
  const [sticker, setSticker] = useState(STICKERS[0]);
  const [brandName, setBrandName] = useState('Photo Booth Studio');
  const [cameraMeta, setCameraMeta] = useState('');
  const [cameraPermission, setCameraPermission] = useState('unknown');
  const [cameraErrorMessage, setCameraErrorMessage] = useState('');
  const [sessionToken, setSessionToken] = useState('');
  const [sessionReady, setSessionReady] = useState(false);
  const [isFlashActive, setIsFlashActive] = useState(false);
  const [previewStrip, setPreviewStrip] = useState(null);
  const [boothTheme, setBoothTheme] = useState('korean');
  const [voiceCountdownEnabled, setVoiceCountdownEnabled] = useState(true);
  const [isPrintAnimating, setIsPrintAnimating] = useState(false);

  const getApiHeaders = (extraHeaders = {}) => ({
    ...(sessionToken ? { 'x-session-token': sessionToken } : {}),
    ...extraHeaders,
  });

  useEffect(() => {
    let mounted = true;

    const bootstrapSession = async () => {
      const cachedToken = localStorage.getItem(SESSION_TOKEN_KEY) || '';
      try {
        const response = await fetch(apiUrl('/api/session'), {
          method: 'POST',
          headers: cachedToken ? { 'x-session-token': cachedToken } : {},
        });

        if (!response.ok) throw new Error('session failed');
        const payload = await response.json();
        const token = payload?.token;
        if (mounted && typeof token === 'string' && token.length) {
          localStorage.setItem(SESSION_TOKEN_KEY, token);
          setSessionToken(token);
        }
      } catch {
        if (mounted && cachedToken) {
          setSessionToken(cachedToken);
        }
      } finally {
        if (mounted) {
          setSessionReady(true);
        }
      }
    };

    bootstrapSession();

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!sessionReady) return;
    let mounted = true;

    const loadPhotos = async () => {
      const cached = parseCachedPhotos(localStorage.getItem(STORAGE_KEY));
      if (mounted && cached.length) {
        setPhotos(cached);
      }

      try {
        const response = await fetch(apiUrl('/api/photos'), {
          headers: getApiHeaders(),
        });
        if (!response.ok) return;
        const data = await response.json();
        if (!mounted || !Array.isArray(data)) return;
        const normalized = data.map((item) => ({ ...item, image: normalizeImageUrl(item.image) }));
        setPhotos(normalized);
      } catch {
        // offline fallback giữ cache local
      }
    };

    loadPhotos();

    return () => {
      mounted = false;
    };
  }, [sessionReady, sessionToken]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(photos));
  }, [photos]);

  useEffect(() => {
    checkHealth();
    startCamera(usingFrontCamera);

    return () => {
      stopCamera();
    };
  }, []);

  useEffect(() => {
    const currentTemplate = FRAME_TEMPLATES.find((item) => item.id === selectedTemplateId);
    if (!currentTemplate) return;
    setFrameColor(currentTemplate.frameColor);
    setFramePreset(currentTemplate.framePreset);
    setFilter(currentTemplate.filter);
    setFilterStrength(currentTemplate.filterStrength);
    setCurrentStripShots([]);
    setSelectedShotIndexes([]);
    setShotOrder([]);
    setSticker(currentTemplate.emojis || STICKERS[0]);
    setStripTitle(currentTemplate.name);
  }, [selectedTemplateId]);

  useEffect(() => {
    setShotOrder((prev) => {
      const maxIndex = currentStripShots.length;
      const kept = prev.filter((idx) => idx < maxIndex);
      for (let i = 0; i < maxIndex; i += 1) {
        if (!kept.includes(i)) kept.push(i);
      }
      return kept;
    });

    setSelectedShotIndexes((prev) => prev.filter((idx) => idx < currentStripShots.length));
  }, [currentStripShots.length]);

  useEffect(() => {
    return () => {
      if (flashTimerRef.current) {
        clearTimeout(flashTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!previewStrip) return;
    setIsPrintAnimating(true);
    const timerId = setTimeout(() => {
      setIsPrintAnimating(false);
    }, 900);
    return () => clearTimeout(timerId);
  }, [previewStrip]);

  useEffect(() => {
    let permissionStatus;

    const watchCameraPermission = async () => {
      if (!navigator.permissions?.query) return;
      try {
        permissionStatus = await navigator.permissions.query({ name: 'camera' });
        setCameraPermission(permissionStatus.state || 'unknown');
        permissionStatus.onchange = () => {
          setCameraPermission(permissionStatus.state || 'unknown');
        };
      } catch {
        // một số trình duyệt không hỗ trợ camera permission query
      }
    };

    watchCameraPermission();

    return () => {
      if (permissionStatus) {
        permissionStatus.onchange = null;
      }
    };
  }, []);

  const checkHealth = async () => {
    try {
      const response = await fetch(apiUrl('/api/health'));
      const data = await response.json();
      setServerStatus(`Server: ${data.status} (${new Date(data.now).toLocaleTimeString()})`);
    } catch {
      setServerStatus('Không kết nối được Node.js server');
    }
  };

  const stopCamera = () => {
    autoControlRef.current = { running: false, paused: false, stopped: true };
    setIsAutoCapturing(false);
    setIsAutoPaused(false);
    setCameraMeta('');
    setStream((current) => {
      if (current) {
        current.getTracks().forEach((track) => track.stop());
      }
      return null;
    });
  };

  const startCamera = async (frontCamera = true) => {
    stopCamera();
    setCameraErrorMessage('');
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: frontCamera ? 'user' : 'environment',
          width: { ideal: 1920, max: 3840 },
          height: { ideal: 1080, max: 2160 },
          frameRate: { ideal: 30, max: 60 },
        },
        audio: false,
      });

      const track = mediaStream.getVideoTracks()[0];
      if (track) {
        const capabilities = track.getCapabilities?.() || {};
        const advanced = [];

        if (capabilities.focusMode?.includes?.('continuous')) {
          advanced.push({ focusMode: 'continuous' });
        }

        if (typeof capabilities.sharpness?.max === 'number') {
          advanced.push({ sharpness: capabilities.sharpness.max });
        }

        if (typeof capabilities.exposureCompensation?.max === 'number') {
          advanced.push({ exposureCompensation: Math.min(capabilities.exposureCompensation.max, 0.4) });
        }

        if (advanced.length) {
          try {
            await track.applyConstraints({ advanced });
          } catch {
            // bỏ qua nếu trình duyệt/camera không hỗ trợ
          }
        }

        const settings = track.getSettings?.() || {};
        if (settings.width && settings.height) {
          setCameraMeta(`${settings.width}x${settings.height}${settings.frameRate ? ` @${Math.round(settings.frameRate)}fps` : ''}`);
        }
      }

      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
        await videoRef.current.play?.();
      }
      setStream(mediaStream);
      setCameraPermission('granted');
    } catch (error) {
      setCameraMeta('');
      if (error?.name === 'NotAllowedError' || error?.name === 'SecurityError') {
        setCameraPermission('denied');
        setCameraErrorMessage('Bạn đã từ chối quyền camera. Hãy bật lại quyền camera cho trang này rồi thử lại.');
      } else if (error?.name === 'NotFoundError' || error?.name === 'DevicesNotFoundError') {
        setCameraPermission('error');
        setCameraErrorMessage('Không tìm thấy camera trên thiết bị của bạn.');
      } else {
        setCameraPermission('error');
        setCameraErrorMessage('Không mở được camera. Vui lòng kiểm tra quyền truy cập và thử lại.');
      }
      console.error(error);
    }
  };

  const handleRetryCamera = async () => {
    await startCamera(usingFrontCamera);
  };

  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  const waitWithAutoControl = async (ms) => {
    let elapsed = 0;
    while (elapsed < ms) {
      if (autoControlRef.current.stopped) return false;

      while (autoControlRef.current.paused) {
        await sleep(120);
        if (autoControlRef.current.stopped) return false;
      }

      const chunk = Math.min(120, ms - elapsed);
      await sleep(chunk);
      elapsed += chunk;
    }
    return true;
  };

  const runCountdown = async (seconds, meta, controlled = false) => {
    if (!seconds) return;
    const shotHint = meta?.totalShots ? `SHOT ${meta.shotIndex}/${meta.totalShots}` : 'SHOT';
    for (let i = seconds; i > 0; i -= 1) {
      setCountdown(i);
      setCountdownLabel(shotHint);
      if (voiceCountdownEnabled) {
        playCountdownVoice(i);
      }

      if (controlled) {
        const ok = await waitWithAutoControl(1000);
        if (!ok) {
          setCountdown(null);
          setCountdownLabel('Ready');
          return false;
        }
      } else {
        await sleep(1000);
      }
    }
    setCountdown(null);
    setCountdownLabel('Ready');
    return true;
  };

  const playCountdownVoice = (value) => {
    if (!('speechSynthesis' in window)) return;
    const textByTheme = {
      korean: `${value}`,
      japanese: `${value}`,
    };
    const utterance = new SpeechSynthesisUtterance(textByTheme[boothTheme] || `${value}`);
    utterance.rate = 0.95;
    utterance.pitch = boothTheme === 'japanese' ? 1.2 : 1.05;
    utterance.volume = 0.35;

    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
  };

  const triggerFlash = () => {
    setIsFlashActive(true);
    if (flashTimerRef.current) {
      clearTimeout(flashTimerRef.current);
    }
    flashTimerRef.current = setTimeout(() => {
      setIsFlashActive(false);
    }, 160);
  };

  const playShutterSound = () => {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;

      if (!audioContextRef.current) {
        audioContextRef.current = new AudioCtx();
      }

      const ctx = audioContextRef.current;
      if (ctx.state === 'suspended') {
        ctx.resume();
      }

      const now = ctx.currentTime;
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();

      osc1.type = 'square';
      osc1.frequency.setValueAtTime(860, now);
      osc1.frequency.exponentialRampToValueAtTime(240, now + 0.08);

      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(430, now);
      osc2.frequency.exponentialRampToValueAtTime(120, now + 0.1);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.17, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);

      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(ctx.destination);

      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + 0.14);
      osc2.stop(now + 0.14);
    } catch {
      // bỏ qua nếu trình duyệt chặn audio
    }
  };

  const captureSingleShot = () => {
    if (!videoRef.current || !canvasRef.current || !stream) return null;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const width = video.videoWidth;
    const height = video.videoHeight;
    const computedFilter = buildFilter(filter, filterStrength);
    const frameInset = Math.max(2, frameSize);
    const radiusPx = Math.max(4, Math.floor((frameRadius / 100) * Math.min(width, height) * 0.35));

    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d');
    ctx.save();
    ctx.translate(width, 0);
    ctx.scale(-1, 1);
    ctx.filter = computedFilter;
    ctx.drawImage(video, 0, 0, width, height);
    ctx.restore();

    const frameGlow = FRAME_PRESETS[framePreset]?.glow || 'rgba(0, 0, 0, 0.3)';
    ctx.save();
    ctx.lineWidth = frameSize;
    ctx.strokeStyle = frameColor;
    ctx.shadowBlur = framePreset === 'neon' ? Math.max(20, frameSize * 1.4) : Math.max(10, frameSize * 0.8);
    ctx.shadowColor = frameGlow;
    drawRoundedRect(
      ctx,
      Math.floor(frameInset / 2),
      Math.floor(frameInset / 2),
      Math.max(1, width - frameInset),
      Math.max(1, height - frameInset),
      radiusPx
    );
    ctx.stroke();
    ctx.restore();

    triggerFlash();
    playShutterSound();

    return canvas.toDataURL('image/jpeg', 0.95);
  };

  const finalizeStrip = async (pendingShots, selectedTemplate) => {
    setIsComposingStrip(true);
    try {
      const stripImage = await composePhotoStrip(pendingShots, selectedTemplate, {
        outputFormat,
        stripTitle,
        sticker,
        brandName,
        qrText: window.location.href,
      });

      const photoRecord = {
        id: crypto.randomUUID(),
        image: stripImage,
        createdAt: new Date().toISOString(),
        templateId: selectedTemplateId,
        stripShots: pendingShots.length,
        outputFormat,
        brandName,
        stripTitle,
        sticker,
        framePreset,
        frameColor,
        frameSize,
        frameRadius,
        filter,
        filterStrength,
      };

      let savedRecord = photoRecord;

      try {
        const response = await fetch(apiUrl('/api/photos'), {
          method: 'POST',
          headers: getApiHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify(photoRecord),
        });

        if (response.ok) {
          const payload = await response.json();
          if (payload?.photo) {
            savedRecord = {
              ...payload.photo,
              image: normalizeImageUrl(payload.photo.image),
            };
          }
        }
      } catch {
        // Không chặn luồng UI nếu API lỗi
      }

      setPhotos((prev) => [savedRecord, ...prev]);
      setSelectedShotIndexes([]);
      setPreviewStrip(savedRecord);
    } finally {
      setIsComposingStrip(false);
    }
  };

  const capturePhoto = async () => {
    if (!stream || isComposingStrip || isAutoCapturing) return;

    const selectedTemplate = FRAME_TEMPLATES.find((item) => item.id === selectedTemplateId) || FRAME_TEMPLATES[0];

    const sessionTarget = SESSION_TARGET;
    const remaining = sessionTarget - currentStripShots.length;
    if (remaining <= 0) return;

    if (!isAutoMode) {
      await runCountdown(Number(timer), { shotIndex: currentStripShots.length + 1, totalShots: sessionTarget }, false);
      const singleShot = captureSingleShot();
      if (!singleShot) return;

      const pendingShots = [...currentStripShots, singleShot].slice(0, sessionTarget);
      setCurrentStripShots(pendingShots);
      return;
    }

    setIsAutoCapturing(true);
    setIsAutoPaused(false);
    autoControlRef.current = { running: true, paused: false, stopped: false };

    try {
      const autoShots = [...currentStripShots];
      for (let i = 0; i < remaining; i += 1) {
        const okCountdown = await runCountdown(
          Number(timer) > 0 ? Number(timer) : 10,
          {
            shotIndex: autoShots.length + 1,
            totalShots: sessionTarget,
          },
          true
        );

        if (!okCountdown || autoControlRef.current.stopped) break;

        const shot = captureSingleShot();
        if (!shot) break;
        autoShots.push(shot);
        setCurrentStripShots(autoShots.slice(0, sessionTarget));

        if (i < remaining - 1) {
          const okDelay = await waitWithAutoControl(autoDelayMs);
          if (!okDelay || autoControlRef.current.stopped) break;
        }
      }
    } finally {
      autoControlRef.current = { running: false, paused: false, stopped: false };
      setIsAutoCapturing(false);
      setIsAutoPaused(false);
      setCountdown(null);
      setCountdownLabel('Ready');
    }
  };

  const pauseAutoCapture = () => {
    if (!isAutoCapturing) return;
    autoControlRef.current.paused = true;
    setIsAutoPaused(true);
  };

  const resumeAutoCapture = () => {
    if (!isAutoCapturing) return;
    autoControlRef.current.paused = false;
    setIsAutoPaused(false);
  };

  const stopAutoCapture = () => {
    if (!isAutoCapturing) return;
    autoControlRef.current.stopped = true;
    autoControlRef.current.paused = false;
    setIsAutoPaused(false);
  };

  const toggleSelectShot = (index) => {
    if (!currentStripShots[index]) return;
    setSelectedShotIndexes((prev) => {
      if (prev.includes(index)) {
        return prev.filter((item) => item !== index);
      }
      if (prev.length >= pickCount) {
        return [...prev.slice(1), index];
      }
      return [...prev, index];
    });
  };

  const handleShotDragStart = (index) => {
    setDraggingShotIndex(index);
  };

  const handleShotDrop = (targetIndex) => {
    if (draggingShotIndex === null || draggingShotIndex === targetIndex) {
      setDraggingShotIndex(null);
      return;
    }

    setShotOrder((prev) => {
      const next = [...prev];
      const fromPos = next.indexOf(draggingShotIndex);
      const toPos = next.indexOf(targetIndex);
      if (fromPos === -1 || toPos === -1) return prev;

      const [moved] = next.splice(fromPos, 1);
      next.splice(toPos, 0, moved);
      return next;
    });
    setDraggingShotIndex(null);
  };

  const createStripFromSelected = async () => {
    if (selectedShotIndexes.length !== pickCount) return;
    const selectedTemplate = FRAME_TEMPLATES.find((item) => item.id === selectedTemplateId) || FRAME_TEMPLATES[0];
    const selectedShots = shotOrder
      .filter((index) => selectedShotIndexes.includes(index))
      .map((index) => currentStripShots[index])
      .filter(Boolean);

    if (selectedShots.length !== pickCount) return;
    await finalizeStrip(selectedShots, selectedTemplate);
    setIsPickerOpen(false);
  };

  const switchCamera = async () => {
    const next = !usingFrontCamera;
    setUsingFrontCamera(next);
    await startCamera(next);
  };

  const downloadLatest = () => {
    if (!photos.length) return;
    setPreviewStrip(photos[0]);
  };

  const downloadStrip = async (record) => {
    if (!record?.image) return;
    const filename = `photobooth-${new Date().toISOString().replace(/[:.]/g, '-')}.jpg`;

    try {
      const response = await fetch(record.image);
      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = objectUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(objectUrl);
    } catch {
      const a = document.createElement('a');
      a.href = record.image;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
    }
  };

  const clearGallery = () => {
    const deletable = photos.filter((photo) => photo.id);
    deletable.forEach((photo) => {
      fetch(apiUrl(`/api/photos/${photo.id}`), {
        method: 'DELETE',
        headers: getApiHeaders(),
      }).catch(() => {});
    });

    setPhotos([]);
    setCurrentStripShots([]);
    setSelectedShotIndexes([]);
    setShotOrder([]);
    setIsPickerOpen(false);
    localStorage.removeItem(STORAGE_KEY);
  };

  const removePhoto = async (photoId) => {
    if (!photoId) return;
    setPhotos((prev) => prev.filter((photo) => photo.id !== photoId));
    try {
      await fetch(apiUrl(`/api/photos/${photoId}`), {
        method: 'DELETE',
        headers: getApiHeaders(),
      });
    } catch {
      // không chặn UI
    }
  };

  const exportSessionZip = async () => {
    try {
      const response = await fetch(apiUrl('/api/photos/export'), {
        headers: getApiHeaders(),
      });

      if (!response.ok) {
        alert('Không thể export ZIP. Hãy đảm bảo session có ảnh.');
        return;
      }

      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = objectUrl;
      a.download = `photo-booth-session-${new Date().toISOString().replace(/[:.]/g, '-')}.zip`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(objectUrl);
    } catch {
      alert('Export ZIP thất bại. Vui lòng thử lại.');
    }
  };

  const resetCurrentStrip = () => {
    setCurrentStripShots([]);
    setSelectedShotIndexes([]);
    setShotOrder([]);
    setIsPickerOpen(false);
  };

  const liveFilter = buildFilter(filter, filterStrength);
  const selectedTemplate = FRAME_TEMPLATES.find((item) => item.id === selectedTemplateId) || FRAME_TEMPLATES[0];
  const filteredTemplates =
    selectedCategory === 'all'
      ? FRAME_TEMPLATES
      : FRAME_TEMPLATES.filter((item) => item.category === selectedCategory);
  const nextShot = Math.min(currentStripShots.length + 1, SESSION_TARGET);
  const isSessionFull = currentStripShots.length >= SESSION_TARGET;
  const sessionProgressPercent = Math.min(100, Math.round((currentStripShots.length / SESSION_TARGET) * 100));

  const koreanStyle = boothTheme === 'korean';

  return (
    <div className={`app theme-${boothTheme}`}>
      <header>
        <h1>📸 Photo Booth Studio</h1>
        <p>{serverStatus}</p>
      </header>

      <div className="steps" role="list" aria-label="Quy trình photobooth">
        <div className="step" role="listitem">
          <span>01</span>
          <p>Chọn khung</p>
        </div>
        <div className="step" role="listitem">
          <span>02</span>
          <p>Chụp ảnh</p>
        </div>
        <div className="step" role="listitem">
          <span>03</span>
          <p>Tải về</p>
        </div>
      </div>

      <section className="card template-browser">
        <div className="template-title-row">
          <h2>🖼️ Chọn Khung Hình</h2>
          <span className="hint">Miễn phí · Hiện đại · Dễ dùng</span>
        </div>

        <div className="template-categories">
          {TEMPLATE_CATEGORIES.map((category) => (
            <button
              key={category.id}
              className={`chip ${selectedCategory === category.id ? 'chip-active' : ''}`}
              onClick={() => setSelectedCategory(category.id)}
            >
              {category.label}
            </button>
          ))}
        </div>

        <div className="template-grid">
          {filteredTemplates.map((template) => (
            <button
              key={template.id}
              className={`template-card ${selectedTemplateId === template.id ? 'template-card-active' : ''}`}
              onClick={() => setSelectedTemplateId(template.id)}
            >
              <div className="template-preview" style={{ background: template.gradient }} />
              <div className="template-meta">
                <strong>{template.name}</strong>
                <span>
                  📷 {template.shots} ảnh {template.emojis}
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>

      <main className="grid">
        <section className="card camera-card">
          <div className="camera-info-row">
            <span className="badge">Template: {selectedTemplate.name}</span>
            <span className="badge badge-soft">
              Shot {nextShot}/{SESSION_TARGET}
            </span>
            <span className="badge badge-soft">Layout {outputFormat}</span>
            {cameraMeta && <span className="badge badge-soft">Camera {cameraMeta}</span>}
            <button
              className="btn secondary compact-btn"
              onClick={() => setBoothTheme((prev) => (prev === 'korean' ? 'japanese' : 'korean'))}
            >
              Theme: {koreanStyle ? 'Korean' : 'Japanese'}
            </button>
          </div>

          <div
            className={`camera-wrap frame-${framePreset}`}
            style={{
              '--frame-color': frameColor,
              '--frame-size': `${frameSize}px`,
              '--frame-radius': `${frameRadius}px`,
            }}
          >
            <video ref={videoRef} autoPlay playsInline muted style={{ filter: liveFilter }} />
            <div className="camera-overlay" aria-hidden="true" />
            {!stream && (cameraPermission === 'denied' || cameraPermission === 'error') && (
              <div className="camera-permission-help">
                <h3>{cameraPermission === 'denied' ? 'Camera đang bị chặn' : 'Không thể mở camera'}</h3>
                <p>
                  {cameraErrorMessage ||
                    'Vui lòng cho phép camera trong trình duyệt (biểu tượng camera cạnh thanh địa chỉ), sau đó bấm thử lại.'}
                </p>
                <div className="camera-permission-actions">
                  <button className="btn primary" onClick={handleRetryCamera}>
                    Thử lại camera
                  </button>
                  <button className="btn secondary" onClick={() => window.location.reload()}>
                    Tải lại trang
                  </button>
                </div>
              </div>
            )}
            {countdown && (
              <div className={`countdown ${koreanStyle ? 'korean-countdown' : 'japanese-countdown'}`}>
                <p>{countdownLabel}</p>
                <strong>{countdown}</strong>
                <small>{koreanStyle ? '준비하세요' : '準備してね'}</small>
              </div>
            )}
            {isFlashActive && <div className="flash-overlay" aria-hidden="true" />}
          </div>

          <div className="controls">
            <button className="btn" onClick={() => startCamera(usingFrontCamera)}>
              Bật camera
            </button>
            <button className="btn secondary" onClick={switchCamera}>
              Đổi camera
            </button>
            <button
              className="btn primary"
              onClick={capturePhoto}
              disabled={!stream || isComposingStrip || isAutoCapturing || isSessionFull}
            >
              {isComposingStrip
                ? 'Đang ghép...'
                : isSessionFull
                  ? 'Đã đủ 10 ảnh'
                  : isAutoMode
                    ? `Bắt đầu auto ${SESSION_TARGET - currentStripShots.length} ảnh`
                    : `Chụp ${nextShot}/${SESSION_TARGET}`}
            </button>
            {isAutoCapturing && (
              <button className="btn secondary" onClick={isAutoPaused ? resumeAutoCapture : pauseAutoCapture}>
                {isAutoPaused ? 'Tiếp tục auto' : 'Tạm dừng auto'}
              </button>
            )}
            {isAutoCapturing && (
              <button className="btn danger" onClick={stopAutoCapture}>
                Dừng auto
              </button>
            )}
            <button className="btn secondary" onClick={downloadLatest} disabled={!photos.length}>
              Tải ảnh mới nhất
            </button>
            <button
              className="btn secondary"
              onClick={resetCurrentStrip}
              disabled={!currentStripShots.length || isComposingStrip}
            >
              Chụp lại session
            </button>
            <button
              className="btn primary"
              onClick={() => setIsPickerOpen(true)}
              disabled={currentStripShots.length < pickCount || isComposingStrip}
            >
              Chọn ảnh & in template
            </button>
          </div>

          <p className="session-note">
            Chụp tối đa {SESSION_TARGET} ảnh, sau đó chọn {pickCount} ảnh để in theo template ({outputFormat}).
          </p>

          <div className="session-progress-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={sessionProgressPercent}>
            <span style={{ width: `${sessionProgressPercent}%` }} />
          </div>

          <div className="strip-progress" aria-live="polite">
            {Array.from({ length: SESSION_TARGET }).map((_, index) => {
              const shot = currentStripShots[index];
              return (
                <div key={index} className={`strip-slot ${shot ? 'strip-slot-filled' : ''}`}>
                  {shot ? <img src={shot} alt={`Shot ${index + 1}`} /> : <span>Shot {index + 1}</span>}
                </div>
              );
            })}
          </div>

          <div className="settings">
            <label>
              Hiệu ứng
              <select value={filter} onChange={(e) => setFilter(e.target.value)}>
                {Object.entries(FILTER_PRESETS).map(([key, value]) => (
                  <option key={key} value={key}>
                    {value.label}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Chế độ chụp
              <select value={isAutoMode ? 'auto' : 'manual'} onChange={(e) => setIsAutoMode(e.target.value === 'auto')}>
                <option value="auto">Auto session</option>
                <option value="manual">Manual từng ảnh</option>
              </select>
            </label>

            <label>
              Nhịp giữa mỗi ảnh ({Math.round(autoDelayMs / 1000)}s)
              <select value={autoDelayMs} onChange={(e) => setAutoDelayMs(Number(e.target.value))}>
                <option value={3000}>3 giây</option>
                <option value={5000}>5 giây</option>
                <option value={8000}>8 giây</option>
                <option value={10000}>10 giây</option>
              </select>
            </label>

            <label>
              Khổ xuất strip
              <select value={outputFormat} onChange={(e) => setOutputFormat(e.target.value)}>
                <option value="vertical">Dọc (Vertical)</option>
                <option value="grid">Grid</option>
              </select>
            </label>

            <label>
              Chọn ảnh để in
              <select value={pickCount} onChange={(e) => setPickCount(Number(e.target.value))}>
                <option value={4}>4 ảnh</option>
                <option value={6}>6 ảnh</option>
              </select>
            </label>

            <label>
              Logo / Brand
              <input
                type="text"
                value={brandName}
                maxLength={28}
                onChange={(e) => setBrandName(e.target.value)}
                placeholder="Tên thương hiệu"
              />
            </label>

            <label>
              Tiêu đề strip
              <input
                type="text"
                value={stripTitle}
                maxLength={24}
                onChange={(e) => setStripTitle(e.target.value)}
                placeholder="Nhập tiêu đề"
              />
            </label>

            <label>
              Sticker
              <select value={sticker} onChange={(e) => setSticker(e.target.value)}>
                {STICKERS.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Cường độ filter ({filterStrength}%)
              <input
                type="range"
                min={0}
                max={100}
                value={filterStrength}
                onChange={(e) => setFilterStrength(Number(e.target.value))}
              />
            </label>

            <label>
              Đếm ngược
              <select value={timer} onChange={(e) => setTimer(Number(e.target.value))}>
                <option value={0}>Không</option>
                <option value={3}>3 giây</option>
                <option value={5}>5 giây</option>
                <option value={8}>8 giây</option>
                <option value={10}>10 giây</option>
              </select>
            </label>

            <label>
              Giọng đếm ngược
              <select
                value={voiceCountdownEnabled ? 'on' : 'off'}
                onChange={(e) => setVoiceCountdownEnabled(e.target.value === 'on')}
              >
                <option value="on">Bật</option>
                <option value="off">Tắt</option>
              </select>
            </label>

            <label>
              Kiểu khung
              <select value={framePreset} onChange={(e) => setFramePreset(e.target.value)}>
                {Object.entries(FRAME_PRESETS).map(([key, value]) => (
                  <option key={key} value={key}>
                    {value.label}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Màu khung
              <input type="color" value={frameColor} onChange={(e) => setFrameColor(e.target.value)} />
            </label>

            <label>
              Độ dày khung ({frameSize}px)
              <input
                type="range"
                min={4}
                max={40}
                value={frameSize}
                onChange={(e) => setFrameSize(Number(e.target.value))}
              />
            </label>

            <label>
              Bo góc khung ({frameRadius}px)
              <input
                type="range"
                min={0}
                max={50}
                value={frameRadius}
                onChange={(e) => setFrameRadius(Number(e.target.value))}
              />
            </label>
          </div>
        </section>

        <section className="card gallery-card">
          <div className="gallery-header">
            <h2>Ảnh đã chụp</h2>
            <span className="badge">{photos.length} ảnh</span>
            <button className="btn secondary compact-btn" onClick={exportSessionZip} disabled={!photos.length}>
              Export ZIP
            </button>
            <button className="btn danger" onClick={clearGallery}>
              Xóa tất cả
            </button>
          </div>
          <div className="gallery">
            {photos.map((photo, index) => (
              <figure key={`${photo.image.slice(0, 30)}-${index}`} className="gallery-item">
                <button className="gallery-preview-btn" onClick={() => setPreviewStrip(photo)}>
                  <img src={photo.image} alt={`Ảnh ${index + 1}`} />
                </button>
                <figcaption>
                  <span>{new Date(photo.createdAt).toLocaleTimeString()}</span>
                  <span>{photo.stripShots ? `${photo.stripShots} shots` : 'single'}</span>
                </figcaption>
                <div className="gallery-actions">
                  <button className="btn secondary compact-btn" onClick={() => setPreviewStrip(photo)}>
                    Xem lại
                  </button>
                  <button className="btn primary compact-btn" onClick={() => downloadStrip(photo)}>
                    Tải
                  </button>
                  {photo.id && (
                    <button className="btn danger compact-btn" onClick={() => removePhoto(photo.id)}>
                      Xóa
                    </button>
                  )}
                </div>
              </figure>
            ))}
            {photos.length === 0 && <p className="gallery-empty">Chưa có ảnh nào. Hãy chụp tấm đầu tiên ✨</p>}
          </div>
        </section>
      </main>

      <footer className="footer-note">Made with 💖 · Photo Booth Studio</footer>

      {previewStrip && (
        <div className="preview-backdrop" role="dialog" aria-modal="true" aria-label="Preview strip">
          <div className={`preview-modal ${isPrintAnimating ? 'preview-printing' : ''}`}>
            <div className="preview-head">
              <h3>Preview Strip</h3>
              <button className="btn secondary" onClick={() => setPreviewStrip(null)}>
                Đóng
              </button>
            </div>
            <img className="preview-image" src={previewStrip.image} alt="Strip preview" />
            <div className="preview-actions">
              <button className="btn primary" onClick={() => downloadStrip(previewStrip)}>
                Tải về ngay
              </button>
              <button className="btn secondary" onClick={() => setPreviewStrip(null)}>
                Tiếp tục chụp
              </button>
            </div>
          </div>
        </div>
      )}

      {isPickerOpen && (
        <div className="preview-backdrop" role="dialog" aria-modal="true" aria-label="Shot picker">
          <div className="preview-modal picker-modal">
            <div className="preview-head">
              <h3>Chọn {pickCount} ảnh từ 10 ảnh đã chụp</h3>
              <button className="btn secondary" onClick={() => setIsPickerOpen(false)}>
                Đóng
              </button>
            </div>

            <p className="picker-hint">
              Kéo thả để đổi thứ tự. Nhấn vào ảnh để chọn/bỏ chọn. Đã chọn: {selectedShotIndexes.length}/{pickCount}
            </p>

            <div className="picker-grid">
              {shotOrder.map((shotIndex) => {
                const image = currentStripShots[shotIndex];
                const selected = selectedShotIndexes.includes(shotIndex);
                return (
                  <button
                    key={shotIndex}
                    type="button"
                    draggable
                    onDragStart={() => handleShotDragStart(shotIndex)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => handleShotDrop(shotIndex)}
                    onClick={() => toggleSelectShot(shotIndex)}
                    className={`picker-item ${selected ? 'picker-item-selected' : ''}`}
                  >
                    <img src={image} alt={`Ảnh ${shotIndex + 1}`} />
                    <span className="picker-item-index">#{shotIndex + 1}</span>
                  </button>
                );
              })}
            </div>

            <div className="preview-actions">
              <button
                className="btn primary"
                onClick={createStripFromSelected}
                disabled={selectedShotIndexes.length !== pickCount || isComposingStrip}
              >
                In template ngay
              </button>
              <button className="btn secondary" onClick={() => setIsPickerOpen(false)}>
                Quay lại camera
              </button>
            </div>
          </div>
        </div>
      )}

      <canvas ref={canvasRef} className="hidden" />
    </div>
  );
}

export default App;
