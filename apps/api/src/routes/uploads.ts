import { Router, Request, Response } from 'express';
import multer from 'multer';
import crypto from 'crypto';
import path from 'path';
import { MinioStorageAdapter } from '../infrastructure/adapters/MinioStorageAdapter';

const router = Router();
const storageAdapter = new MinioStorageAdapter();

const MAX_FILE_SIZE = 30 * 1024 * 1024; // 30MB limit
const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'application/pdf'];

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE
  },
  fileFilter: (req, file, cb) => {
    if (ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('INVALID_FILE_TYPE'));
    }
  }
});

router.post('/', (req: Request, res: Response): void => {
  upload.single('file')(req, res, async (err: any) => {
    if (err) {
      if (err.message === 'INVALID_FILE_TYPE') {
        res.status(400).json({ error: 'Disallowed file type. Allowed: jpg, png, pdf' });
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

    try {
      const bucketName = process.env.MINIO_BUCKET || 'pixeltopieces';
      
      const ext = path.extname(req.file.originalname);
      const fileName = `${crypto.randomUUID()}${ext}`;
      
      const objectName = await storageAdapter.uploadFile(
        bucketName,
        fileName,
        req.file.buffer,
        req.file.mimetype
      );

      res.status(200).json({
        message: 'File uploaded successfully',
        fileId: objectName
      });
    } catch (error) {
      res.status(500).json({ error: 'Failed to upload file to storage' });
    }
  });
});

export default router;
