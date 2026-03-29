import express from 'express';
import cors from 'cors';
import { randomUUID } from 'node:crypto';
import { promises as fs } from 'node:fs';
import { createReadStream } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import archiver from 'archiver';

const app = express();
const port = process.env.PORT || 4000;
const corsOrigin = process.env.CORS_ORIGIN || '*';
const bodyLimitMb = Number(process.env.BODY_LIMIT_MB || 10);
const storageMaxPhotos = Number(process.env.STORAGE_MAX_PHOTOS || 300);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dataDir = path.resolve(__dirname, '../data');
const uploadDir = path.join(dataDir, 'uploads');
const metadataFile = path.join(dataDir, 'photos.json');

app.use(
  cors({
    origin: corsOrigin === '*' ? true : corsOrigin.split(',').map((item) => item.trim()),
  })
);
app.use(express.json({ limit: `${bodyLimitMb}mb` }));
app.use('/uploads', express.static(uploadDir));

const MIME_TO_EXT = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

let capturedPhotos = [];
const activeSessions = new Set();
const uploadRateMap = new Map();

const RATE_LIMIT_WINDOW_MS = Number(process.env.RATE_LIMIT_WINDOW_MS || 10 * 60 * 1000);
const RATE_LIMIT_MAX_UPLOADS = Number(process.env.RATE_LIMIT_MAX_UPLOADS || 30);

async function ensureStorage() {
  await fs.mkdir(uploadDir, { recursive: true });
  try {
    const raw = await fs.readFile(metadataFile, 'utf8');
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      capturedPhotos = parsed;
    }
  } catch {
    capturedPhotos = [];
    await fs.writeFile(metadataFile, JSON.stringify(capturedPhotos, null, 2), 'utf8');
  }
}

async function saveMetadata() {
  await fs.writeFile(metadataFile, JSON.stringify(capturedPhotos, null, 2), 'utf8');
}

function extractImageParts(dataUrl) {
  const match = /^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/.exec(dataUrl);
  if (!match) return null;
  return {
    mimeType: match[1],
    base64Data: match[2],
  };
}

function normalizePhotoRecord(record) {
  if (!record || typeof record !== 'object') return null;
  return {
    ...record,
    image: typeof record.image === 'string' ? record.image : '',
    createdAt: record.createdAt || new Date().toISOString(),
  };
}

function getSessionToken(req) {
  const token = req.headers['x-session-token'];
  return typeof token === 'string' ? token.trim() : '';
}

function isValidSessionToken(token) {
  return /^[a-f0-9]{32}$/i.test(token);
}

function generateSessionToken() {
  return randomUUID().replace(/-/g, '');
}

function requireSession(req, res, next) {
  const sessionToken = getSessionToken(req);
  if (!isValidSessionToken(sessionToken)) {
    return res.status(401).json({ message: 'Thiếu hoặc sai session token.' });
  }

  activeSessions.add(sessionToken);
  req.sessionToken = sessionToken;
  return next();
}

function checkUploadRateLimit(key) {
  const now = Date.now();
  const windowStart = now - RATE_LIMIT_WINDOW_MS;
  const existing = uploadRateMap.get(key) || [];
  const recent = existing.filter((ts) => ts > windowStart);

  if (recent.length >= RATE_LIMIT_MAX_UPLOADS) {
    const retryAfterMs = recent[0] + RATE_LIMIT_WINDOW_MS - now;
    return { limited: true, retryAfterSec: Math.max(1, Math.ceil(retryAfterMs / 1000)) };
  }

  recent.push(now);
  uploadRateMap.set(key, recent);
  return { limited: false, retryAfterSec: 0 };
}

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'photo-booth-server',
    now: new Date().toISOString(),
  });
});

app.post('/api/session', (req, res) => {
  const incoming = getSessionToken(req);
  if (isValidSessionToken(incoming)) {
    activeSessions.add(incoming);
    return res.json({ token: incoming });
  }

  const token = generateSessionToken();
  activeSessions.add(token);
  return res.status(201).json({ token });
});

app.post('/api/photos', requireSession, async (req, res) => {
  const { image, createdAt } = req.body;
  const sessionToken = req.sessionToken;

  const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown';
  const limiter = checkUploadRateLimit(`${sessionToken}:${ip}`);
  if (limiter.limited) {
    return res.status(429).json({
      message: `Bạn upload quá nhanh. Thử lại sau ${limiter.retryAfterSec}s.`,
      retryAfterSec: limiter.retryAfterSec,
    });
  }

  if (!image || typeof image !== 'string') {
    return res.status(400).json({ message: 'Thiếu dữ liệu ảnh.' });
  }

  const imageParts = extractImageParts(image);
  if (!imageParts) {
    return res.status(400).json({ message: 'Định dạng ảnh không hợp lệ.' });
  }

  const ext = MIME_TO_EXT[imageParts.mimeType] || 'jpg';
  const id = randomUUID();
  const fileName = `${id}.${ext}`;
  const filePath = path.join(uploadDir, fileName);

  try {
    await fs.writeFile(filePath, Buffer.from(imageParts.base64Data, 'base64'));
  } catch {
    return res.status(500).json({ message: 'Không thể lưu file ảnh.' });
  }

  const photoRecord = normalizePhotoRecord({
    ...req.body,
    id,
    sessionToken,
    image: `/uploads/${fileName}`,
    createdAt: createdAt || new Date().toISOString(),
  });

  capturedPhotos.unshift(photoRecord);

  if (capturedPhotos.length > storageMaxPhotos) {
    const removed = capturedPhotos.pop();
    if (removed?.image?.startsWith('/uploads/')) {
      const oldFileName = removed.image.replace('/uploads/', '');
      const oldFilePath = path.join(uploadDir, oldFileName);
      await fs.unlink(oldFilePath).catch(() => {});
    }
  }

  await saveMetadata();

  return res.status(201).json({ message: 'Đã lưu ảnh vào server storage.', photo: photoRecord });
});

app.get('/api/photos', requireSession, (req, res) => {
  const sessionToken = req.sessionToken;
  const sessionPhotos = capturedPhotos.filter((photo) => photo.sessionToken === sessionToken);
  res.json(sessionPhotos);
});

app.get('/api/photos/export', requireSession, async (req, res) => {
  const sessionToken = req.sessionToken;
  const sessionPhotos = capturedPhotos.filter((photo) => photo.sessionToken === sessionToken);

  if (!sessionPhotos.length) {
    return res.status(404).json({ message: 'Session chưa có ảnh để export.' });
  }

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  res.setHeader('Content-Type', 'application/zip');
  res.setHeader('Content-Disposition', `attachment; filename="photo-booth-${timestamp}.zip"`);

  const archive = archiver('zip', { zlib: { level: 9 } });
  archive.on('error', () => {
    if (!res.headersSent) {
      res.status(500).json({ message: 'Không thể export ZIP.' });
    } else {
      res.end();
    }
  });

  archive.pipe(res);

  sessionPhotos.forEach((photo, index) => {
    if (!photo.image?.startsWith('/uploads/')) return;
    const fileName = photo.image.replace('/uploads/', '');
    const filePath = path.join(uploadDir, fileName);
    const ext = path.extname(fileName) || '.jpg';
    const safeIndex = String(index + 1).padStart(2, '0');
    archive.append(createReadStream(filePath), { name: `strip-${safeIndex}${ext}` });
  });

  archive.append(
    JSON.stringify(
      sessionPhotos.map((photo) => ({
        id: photo.id,
        createdAt: photo.createdAt,
        stripShots: photo.stripShots,
        outputFormat: photo.outputFormat,
        brandName: photo.brandName,
        stripTitle: photo.stripTitle,
      })),
      null,
      2
    ),
    { name: 'metadata.json' }
  );

  await archive.finalize();
});

app.delete('/api/photos/:id', requireSession, async (req, res) => {
  const { id } = req.params;
  const sessionToken = req.sessionToken;
  const index = capturedPhotos.findIndex((photo) => photo.id === id && photo.sessionToken === sessionToken);
  if (index === -1) {
    return res.status(404).json({ message: 'Không tìm thấy ảnh.' });
  }

  const [removed] = capturedPhotos.splice(index, 1);
  if (removed?.image?.startsWith('/uploads/')) {
    const fileName = removed.image.replace('/uploads/', '');
    const filePath = path.join(uploadDir, fileName);
    await fs.unlink(filePath).catch(() => {});
  }

  await saveMetadata();
  return res.json({ message: 'Đã xóa ảnh.' });
});

ensureStorage()
  .then(() => {
    app.listen(port, () => {
      console.log(`Photo Booth server đang chạy: http://localhost:${port}`);
    });
  })
  .catch((error) => {
    console.error('Không thể khởi tạo storage cho Photo Booth server.', error);
    process.exit(1);
  });
