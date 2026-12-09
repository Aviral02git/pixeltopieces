import { BlobStorePort } from '../../ports/BlobStorePort';
import * as Minio from 'minio';

export class MinioBlobStoreAdapter implements BlobStorePort {
  private minioClient: Minio.Client;

  constructor() {
    this.minioClient = new Minio.Client({
      endPoint: process.env.MINIO_ENDPOINT || 'localhost',
      port: parseInt(process.env.MINIO_PORT || '9000'),
      useSSL: false,
      accessKey: process.env.MINIO_ROOT_USER || 'minioadmin',
      secretKey: process.env.MINIO_ROOT_PASSWORD || 'minioadmin',
    });
  }

  async uploadFile(bucketName: string, objectName: string, filePath: string, metaData: any = {}): Promise<void> {
    await this.minioClient.fPutObject(bucketName, objectName, filePath, metaData);
  }

  async getFileUrl(bucketName: string, objectName: string): Promise<string> {
    return await this.minioClient.presignedGetObject(bucketName, objectName, 24 * 60 * 60);
  }
}
