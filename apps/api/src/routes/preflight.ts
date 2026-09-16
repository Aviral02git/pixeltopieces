import { Router, Request, Response } from 'express';
import { PreflightService } from '../services/PreflightService';

const router = Router();
const preflightService = new PreflightService();

// POST /api/v1/preflight/inspect/:fileId?sku=...
router.post('/inspect/:fileId', async (req: Request, res: Response): Promise<void> => {
  try {
    const { fileId } = req.params;
    const sku = (req.query.sku as string) || (req.body?.sku as string) || undefined;

    if (!fileId) {
      res.status(400).json({ error: 'Missing required parameter: fileId' });
      return;
    }

    const report = await preflightService.inspectArtwork(fileId, sku);
    res.status(200).json(report);
  } catch (err: any) {
    console.error('[POST /preflight/inspect Error]', err);
    res.status(500).json({ error: 'Failed to execute preflight inspection' });
  }
});

export default router;
