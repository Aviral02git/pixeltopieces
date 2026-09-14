import * as Minio from 'minio';
import { StorageAdapter } from './StorageAdapter';

export class MinioStorageAdapter implements StorageAdapter {
  private client: Minio.Client;

  constructor() {
    this.client = new Minio.Client({
      endPoint: process.env.MINIO_ENDPOINT || 'localhost',
      port: parseInt(process.env.MINIO_PORT || '9000'),
      useSSL: false,
      accessKey: process.env.MINIO_ROOT_USER || 'minioadmin',
      secretKey: process.env.MINIO_ROOT_PASSWORD || 'minioadmin',
    });
  }

  async uploadFile(bucketName: string, objectName: string, buffer: Buffer, contentType: string): Promise<string> {
    await this.client.putObject(bucketName, objectName, buffer, buffer.length, {
      'Content-Type': contentType,
    });
    return objectName;
  }

  async checkHealth(): Promise<boolean> {
    try {
      await this.client.listBuckets();
      return true;
    } catch (e) {
      return false;
    }
  }

  async fileExists(bucketName: string, objectName: string): Promise<boolean> {
    try {
      await this.client.statObject(bucketName, objectName);
      return true;
    } catch (e) {
      return false;
    }
  }

  async getFileStream(bucketName: string, objectName: string): Promise<{ stream: NodeJS.ReadableStream; contentType: string; size: number }> {
    const stat = await this.client.statObject(bucketName, objectName);
    const stream = await this.client.getObject(bucketName, objectName);
    return {
      stream,
      contentType: (stat.metaData && stat.metaData['content-type']) || 'application/octet-stream',
      size: stat.size,
    };
  }

  async getFileBuffer(bucketName: string, objectName: string): Promise<Buffer> {
    const { stream } = await this.getFileStream(bucketName, objectName);
    const chunks: Buffer[] = [];
    return new Promise((resolve, reject) => {
      stream.on('data', (chunk) => chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)));
      stream.on('end', () => resolve(Buffer.concat(chunks)));
      stream.on('error', (err) => reject(err));
    });
  }
}
