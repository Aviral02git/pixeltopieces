export interface BlobStorePort {
  uploadFile(bucketName: string, objectName: string, filePath: string, metaData?: any): Promise<void>;
  getFileUrl(bucketName: string, objectName: string): Promise<string>;
}
