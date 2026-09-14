import sharp from 'sharp';
import { StorageAdapter } from '../infrastructure/adapters/StorageAdapter';
import { MinioStorageAdapter } from '../infrastructure/adapters/MinioStorageAdapter';

export interface PreflightReport {
  status: 'PASSED' | 'WARNING' | 'FAILED';
  dpi: number;
  isDpiValid: boolean;
  dimensions: { widthPx: number; heightPx: number };
  bleedCompliant: boolean;
  colorSpace: string;
  warnings: string[];
  errors: string[];
  inspectedAt: string;
}

export class PreflightService {
  private storageAdapter: StorageAdapter;
  private bucketName: string;

  constructor(storageAdapter?: StorageAdapter) {
    this.storageAdapter = storageAdapter || new MinioStorageAdapter();
    this.bucketName = process.env.MINIO_BUCKET || 'pixeltopieces-uploads';
  }

  async inspectArtwork(fileId: string): Promise<PreflightReport> {
    const inspectedAt = new Date().toISOString();
    try {
      const exists = await this.storageAdapter.fileExists(this.bucketName, fileId);
      if (!exists) {
        return {
          status: 'FAILED',
          dpi: 0,
          isDpiValid: false,
          dimensions: { widthPx: 0, heightPx: 0 },
          bleedCompliant: false,
          colorSpace: 'unknown',
          warnings: [],
          errors: [`Artwork file '${fileId}' not found in object storage bucket`],
          inspectedAt,
        };
      }

      const buffer = await this.storageAdapter.getFileBuffer(this.bucketName, fileId);
      return await this.inspectBuffer(buffer, inspectedAt);
    } catch (err: any) {
      return {
        status: 'FAILED',
        dpi: 0,
        isDpiValid: false,
        dimensions: { widthPx: 0, heightPx: 0 },
        bleedCompliant: false,
        colorSpace: 'unknown',
        warnings: [],
        errors: [`Preflight inspection failed: ${err.message}`],
        inspectedAt,
      };
    }
  }

  async inspectBuffer(buffer: Buffer, inspectedAt = new Date().toISOString()): Promise<PreflightReport> {
    const warnings: string[] = [];
    const errors: string[] = [];

    try {
      const image = sharp(buffer);
      const metadata = await image.metadata();

      const widthPx = metadata.width || 0;
      const heightPx = metadata.height || 0;

      if (!widthPx || !heightPx) {
        return {
          status: 'FAILED',
          dpi: 0,
          isDpiValid: false,
          dimensions: { widthPx: 0, heightPx: 0 },
          bleedCompliant: false,
          colorSpace: 'unknown',
          warnings: [],
          errors: ['Unable to read image dimensions: zero or corrupt geometry'],
          inspectedAt,
        };
      }

      // Visiting card canvas with 3mm bleed on all 4 sides:
      // 91mm x 56mm (3.582677 x 2.204724 inches)
      const maxDim = Math.max(widthPx, heightPx);
      const minDim = Math.min(widthPx, heightPx);

      // Resolution (DPI): Calculate based on pixel dimensions relative to 91x56mm canvas
      const dpiW = Math.round(maxDim / 3.582677);
      const dpiH = Math.round(minDim / 2.204724);
      const effectiveDpi = Math.min(dpiW, dpiH);
      const dpi = (metadata.density && metadata.density >= 300) ? metadata.density : effectiveDpi;

      const isDpiValid = dpi >= 300;
      if (!isDpiValid) {
        errors.push(`Resolution (${dpi} DPI) is below minimum offset threshold of 300 DPI.`);
      }

      // Bleed Margins: Must meet or exceed minimum bleed canvas (1075 x 661 px)
      const bleedCompliant = maxDim >= 1075 && minDim >= 661;
      if (!bleedCompliant) {
        errors.push(`Canvas dimensions (${widthPx}x${heightPx} px) are below the required 3mm bleed margin (minimum 1075x661 px for 91x56mm).`);
      }

      // Color Space check: Detect color channels (cmyk, srgb, rgb)
      const colorSpace = (metadata.space || 'unknown').toLowerCase();
      const isCmyk = colorSpace === 'cmyk';
      if (!isCmyk) {
        warnings.push(`Artwork is in ${colorSpace.toUpperCase()} color space. Commercial offset presses require CMYK; colors may shift during automated plate conversion.`);
      }

      let status: 'PASSED' | 'WARNING' | 'FAILED' = 'PASSED';
      if (errors.length > 0) {
        status = 'FAILED';
      } else if (warnings.length > 0) {
        status = 'WARNING';
      }

      return {
        status,
        dpi,
        isDpiValid,
        dimensions: { widthPx, heightPx },
        bleedCompliant,
        colorSpace,
        warnings,
        errors,
        inspectedAt,
      };
    } catch (err: any) {
      return {
        status: 'FAILED',
        dpi: 0,
        isDpiValid: false,
        dimensions: { widthPx: 0, heightPx: 0 },
        bleedCompliant: false,
        colorSpace: 'unknown',
        warnings: [],
        errors: [`Image parsing failed: ${err.message}`],
        inspectedAt,
      };
    }
  }
}
