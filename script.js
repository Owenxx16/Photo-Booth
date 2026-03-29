const video = document.getElementById('video');
const canvas = document.getElementById('canvas');
const gallery = document.getElementById('gallery');
const countdownEl = document.getElementById('countdown');

const startBtn = document.getElementById('startBtn');
const captureBtn = document.getElementById('captureBtn');
const switchBtn = document.getElementById('switchBtn');
const downloadBtn = document.getElementById('downloadBtn');
const clearBtn = document.getElementById('clearBtn');

const filterSelect = document.getElementById('filterSelect');
const timerSelect = document.getElementById('timerSelect');

let stream = null;
let usingFrontCamera = true;
let latestPhoto = null;
const STORAGE_KEY = 'photo_booth_images_v1';

function savePhotos() {
  const photos = [...gallery.querySelectorAll('img')].map((img) => img.src);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(photos));
}

function loadPhotos() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) return;

  try {
    const photos = JSON.parse(saved);
    photos.forEach(addPhotoToGallery);
    if (photos.length > 0) {
      latestPhoto = photos[0];
      downloadBtn.disabled = false;
    }
  } catch {
    localStorage.removeItem(STORAGE_KEY);
  }
}

function addPhotoToGallery(dataUrl) {
  const img = document.createElement('img');
  img.src = dataUrl;
  img.alt = 'Ảnh photobooth';
  gallery.prepend(img);
}

async function startCamera() {
  stopCamera();
  try {
    const constraints = {
      video: {
        facingMode: usingFrontCamera ? 'user' : 'environment',
        width: { ideal: 1280 },
        height: { ideal: 720 },
      },
      audio: false,
    };

    stream = await navigator.mediaDevices.getUserMedia(constraints);
    video.srcObject = stream;
    captureBtn.disabled = false;
    startBtn.textContent = 'Bật lại camera';
  } catch (error) {
    alert('Không thể mở camera. Hãy kiểm tra quyền truy cập camera và chạy bằng localhost/https.');
    console.error(error);
  }
}

function stopCamera() {
  if (!stream) return;
  stream.getTracks().forEach((track) => track.stop());
  stream = null;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function runCountdown(seconds) {
  if (!seconds) return;
  countdownEl.classList.remove('hidden');

  for (let i = seconds; i > 0; i--) {
    countdownEl.textContent = i;
    await sleep(1000);
  }

  countdownEl.classList.add('hidden');
}

async function capturePhoto() {
  if (!stream) return;

  const timer = Number(timerSelect.value);
  await runCountdown(timer);

  const width = video.videoWidth;
  const height = video.videoHeight;
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');

  // Lật ảnh theo chiều ngang để giống phần preview
  ctx.save();
  ctx.translate(width, 0);
  ctx.scale(-1, 1);
  ctx.filter = filterSelect.value;
  ctx.drawImage(video, 0, 0, width, height);
  ctx.restore();

  const dataUrl = canvas.toDataURL('image/jpeg', 0.95);
  latestPhoto = dataUrl;

  addPhotoToGallery(dataUrl);
  savePhotos();
  downloadBtn.disabled = false;
}

function downloadLatest() {
  if (!latestPhoto) return;
  const a = document.createElement('a');
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  a.href = latestPhoto;
  a.download = `photobooth-${timestamp}.jpg`;
  a.click();
}

function clearGallery() {
  gallery.innerHTML = '';
  latestPhoto = null;
  downloadBtn.disabled = true;
  localStorage.removeItem(STORAGE_KEY);
}

filterSelect.addEventListener('change', () => {
  video.style.filter = filterSelect.value;
});

startBtn.addEventListener('click', startCamera);
captureBtn.addEventListener('click', capturePhoto);
switchBtn.addEventListener('click', async () => {
  usingFrontCamera = !usingFrontCamera;
  await startCamera();
});
downloadBtn.addEventListener('click', downloadLatest);
clearBtn.addEventListener('click', clearGallery);

window.addEventListener('beforeunload', stopCamera);

loadPhotos();
startCamera();
