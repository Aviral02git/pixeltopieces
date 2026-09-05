export interface StorageAdapter {
  uploadFile(bucketName: string, objectName: string, buffer: Buffer, contentType: string): Promise<string>;
  checkHealth(): Promise<boolean>;
}
