import { Router, Request, Response } from 'express';
import multer from 'multer';
import crypto from 'crypto';
import path from 'path';
import { MinioStorageAdapter } from '../infrastructure/adapters/MinioStorageAdapter';

const router = Router();
const storageAdapter = new MinioStorageAdapter();

const MAX_FILE_SIZE = 30 * 1024 * 1024; // 30MB limit

// Supported extensions per architecture_parameters.yaml & product-catalog.md: [pdf, png, jpg, tiff]
const ALLOWED_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.pdf', '.tif', '.tiff'];

// Allowed MIME types across browsers, platforms, Postman, and OS variants
const ALLOWED_MIME_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/pjpeg',
  'image/png',
  'image/x-png',
  'application/pdf',
  'application/x-pdf',
  'image/tiff',
  'image/x-tiff'
];

// Detect genuine MIME type from buffer magic bytes (file signature)
function detectMimeTypeFromMagicBytes(buffer: Buffer): string | null {
  if (!buffer || buffer.length < 4) return null;

  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return 'image/png';
  }

  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg';
  }

  if (buffer[0] === 0x25 && buffer[1] === 0x50 && buffer[2] === 0x44 && buffer[3] === 0x46) {
    return 'application/pdf';
  }

  if (
    (buffer[0] === 0x49 && buffer[1] === 0x49 && buffer[2] === 0x2a && buffer[3] === 0x00) ||
    (buffer[0] === 0x4d && buffer[1] === 0x4d && buffer[2] === 0x00 && buffer[3] === 0x2a)
  ) {
    return 'image/tiff';
  }

  return null;
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE
  },
  fileFilter: (req, file, cb) => {
    const rawMime = (file.mimetype || '').toLowerCase();
    const ext = path.extname(file.originalname || '').toLowerCase();

    const isAllowedMime = ALLOWED_MIME_TYPES.includes(rawMime);
    const isAllowedExt = ALLOWED_EXTENSIONS.includes(ext);
    const isGenericMime = [
      'application/octet-stream',
      'binary/octet-stream',
      '',
      'application/x-download',
      'application/download'
    ].includes(rawMime);

    if (isAllowedMime || (isGenericMime && isAllowedExt) || isAllowedExt) {
      cb(null, true);
    } else {
      console.warn(`[Upload Rejected] Filter rejected: originalname="${file.originalname}", mimetype="${file.mimetype}"`);
      cb(new Error('INVALID_FILE_TYPE'));
    }
  }
});

router.post('/', (req: Request, res: Response): void => {
  upload.single('file')(req, res, async (err: any) => {
    if (err) {
      if (err.message === 'INVALID_FILE_TYPE') {
        res.status(400).json({ error: 'Disallowed file type. Allowed: jpg, png, pdf, tiff' });
        return;
      }
      if (err.code === 'LIMIT_FILE_SIZE') {
        res.status(400).json({ error: 'File exceeds the maximum limit of 30MB' });
        return;
      }
      res.status(500).json({ error: 'Upload processing failed', details: err.message });
      return;
    }

    if (!req.file) {
      res.status(400).json({ error: 'No file provided' });
      return;
    }

    const detectedMime = detectMimeTypeFromMagicBytes(req.file.buffer);
    const ext = path.extname(req.file.originalname).toLowerCase();

    console.log(`[Upload Buffer] originalname="${req.file.originalname}", clientMime="${req.file.mimetype}", detectedMime="${detectedMime}", size=${req.file.size}`);

    if (!detectedMime) {
      res.status(400).json({ error: 'Disallowed file type. File contents do not match allowed formats (jpg, png, pdf, tiff)' });
      return;
    }

    const finalMimeType = detectedMime;

    try {
      const bucketName = process.env.MINIO_BUCKET || 'pixeltopieces';
      const fileExt = ext || (finalMimeType === 'image/png' ? '.png' : finalMimeType === 'application/pdf' ? '.pdf' : '.jpg');
      const fileName = `${crypto.randomUUID()}${fileExt}`;
      
      const objectName = await storageAdapter.uploadFile(
        bucketName,
        fileName,
        req.file.buffer,
        finalMimeType
      );

      res.status(200).json({
        message: 'File uploaded successfully',
        fileId: objectName,
        contentType: finalMimeType
      });
    } catch (error) {
      console.error('[Upload Error] MinIO upload failed:', error);
      res.status(500).json({ error: 'Failed to upload file to storage' });
    }
  });
});

// GET /api/v1/uploads/:fileId - Serve artwork file stream for previews and downloads
router.get('/:fileId', async (req: Request, res: Response): Promise<void> => {
  try {
    const { fileId } = req.params;
    const bucketName = process.env.MINIO_BUCKET || 'pixeltopieces';
    const { stream, contentType, size } = await storageAdapter.getFileStream(bucketName, fileId);
    
    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Length', size);
    res.setHeader('Cache-Control', 'public, max-age=86400');
    stream.pipe(res);
  } catch (err: any) {
    res.status(404).json({ error: 'File not found' });
  }
});

export default router;
