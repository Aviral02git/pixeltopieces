export interface StorageAdapter {
  uploadFile(bucketName: string, objectName: string, buffer: Buffer, contentType: string): Promise<string>;
  checkHealth(): Promise<boolean>;
  fileExists(bucketName: string, objectName: string): Promise<boolean>;
  getFileStream(bucketName: string, objectName: string): Promise<{ stream: NodeJS.ReadableStream; contentType: string; size: number }>;
  getFileBuffer(bucketName: string, objectName: string): Promise<Buffer>;
}
