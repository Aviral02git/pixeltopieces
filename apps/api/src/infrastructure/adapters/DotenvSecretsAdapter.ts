import { SecretsPort } from '../../ports/SecretsPort';
import * as dotenv from 'dotenv';

dotenv.config();

export class DotenvSecretsAdapter implements SecretsPort {
  getSecret(key: string): string {
    const value = process.env[key];
    if (!value) {
      throw new Error(`Secret ${key} not found`);
    }
    return value;
  }
}
