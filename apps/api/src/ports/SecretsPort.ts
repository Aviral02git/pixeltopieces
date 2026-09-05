export interface SecretsPort {
  getSecret(key: string): string;
}
