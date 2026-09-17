import { Router, Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { PreflightService } from '../services/PreflightService';
import { pdfGeneratorService } from '../services/PdfGeneratorService';

const router = Router();
const prisma = new PrismaClient();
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

// POST /api/v1/preflight/generate-pdf/:orderItemId
// Triggers generation and persistence of high-res print-ready PDF
router.post('/generate-pdf/:orderItemId', async (req: Request, res: Response): Promise<void> => {
  try {
    const { orderItemId } = req.params;

    const item = await prisma.orderItem.findUnique({
      where: { id: orderItemId },
      include: { order: true },
    });

    if (!item) {
      res.status(404).json({ error: 'Order item not found' });
      return;
    }

    const result = await pdfGeneratorService.generatePrintReadyPdf({
      artworkFileId: item.artworkFileId,
      sku: item.sku,
      orderNumber: item.order.orderNumber,
      customerName: item.order.customerName,
      options: item.options as Record<string, any>,
    });

    // Update OrderItem with the generated PDF fileId
    await prisma.orderItem.update({
      where: { id: item.id },
      data: { printPdfFileId: result.fileId },
    });

    res.status(200).json({
      success: true,
      orderItemId: item.id,
      fileId: result.fileId,
      printPdfFileId: result.fileId,
      fileName: result.fileName,
      pageDimensions: result.pageDimensions,
      trimDimensions: result.trimDimensions,
      bleedMm: result.bleedMm,
      slugMarginMm: result.slugMarginMm,
    });
  } catch (err: any) {
    console.error('[POST /preflight/generate-pdf Error]', err);
    res.status(500).json({ error: 'Failed to generate print-ready PDF' });
  }
});

export default router;

