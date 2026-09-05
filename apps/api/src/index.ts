import express from 'express';
import cors from 'cors';
import { Client } from 'pg';
import { createClient } from 'redis';
import { DotenvSecretsAdapter } from './infrastructure/adapters/DotenvSecretsAdapter';
import { MinioStorageAdapter } from './infrastructure/adapters/MinioStorageAdapter';
import productRoutes from './routes/products';
import uploadRoutes from './routes/uploads';
import adminProductRoutes from './routes/admin/products';

const app = express();
app.use(cors());
app.use(express.json());
const secrets = new DotenvSecretsAdapter();
const port = secrets.getSecret('PORT') || 3000;

app.get('/health', async (req, res) => {
  const status: any = { db: 'down', redis: 'down', minio: 'down' };
  let allHealthy = true;

  try {
    const pgClient = new Client({ connectionString: process.env.DATABASE_URL });
    await pgClient.connect();
    status.db = 'up';
    await pgClient.end();
  } catch (e) {
    allHealthy = false;
  }

  try {
    const redisClient = createClient({ url: process.env.REDIS_URL });
    await redisClient.connect();
    status.redis = 'up';
    await redisClient.disconnect();
  } catch (e) {
    allHealthy = false;
  }

  try {
    const storageAdapter = new MinioStorageAdapter();
    const isMinioHealthy = await storageAdapter.checkHealth();
    if (isMinioHealthy) {
      status.minio = 'up';
    } else {
      allHealthy = false;
    }
  } catch (e) {
    allHealthy = false;
  }

  if (allHealthy) {
    res.status(200).json({ status: 'ok', services: status });
  } else {
    res.status(503).json({ status: 'error', message: 'Some dependencies are unreachable', services: status });
  }
});

app.use('/api/v1/products', productRoutes);
app.use('/api/v1/uploads', uploadRoutes);
app.use('/api/v1/admin/products', adminProductRoutes);

app.listen(port as number, '0.0.0.0', () => {
  console.log(`Backend API running on port ${port}`);
});
