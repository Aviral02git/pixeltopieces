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
      'Content-Type': contentType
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
}
