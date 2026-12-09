import express from 'express';
import cors from 'cors';
import { Client } from 'pg';
import { createClient } from 'redis';
import session from 'express-session';
import RedisStore from 'connect-redis';
import { DotenvSecretsAdapter } from './infrastructure/adapters/DotenvSecretsAdapter';
import { MinioStorageAdapter } from './infrastructure/adapters/MinioStorageAdapter';
import productRoutes from './routes/products';
import uploadRoutes from './routes/uploads';
import adminProductRoutes from './routes/admin/products';
import adminRoutes from './routes/admin';
import authRoutes from './routes/auth';
import contactRoutes from './routes/contact';
import cartRoutes from './routes/cart';
import checkoutRoutes from './routes/checkout';
import orderRoutes from './routes/orders';
import preflightRoutes from './routes/preflight';
import paymentRoutes from './routes/payments';

const app = express();

app.use(
  cors({
    origin: (origin, callback) => {
      callback(null, true);
    },
    credentials: true,
  })
);

app.use(
  express.json({
    verify: (req: any, _res, buf) => {
      req.rawBody = buf;
    },
  })
);

const secrets = new DotenvSecretsAdapter();
const port = secrets.getSecret('PORT') || 3000;

// Configure Redis client for session store
const redisUrl = process.env.REDIS_URL || 'redis://redis:6379';
const sessionRedisClient = createClient({
  url: redisUrl,
  socket: {
    reconnectStrategy: (retries) => Math.min(retries * 50, 1000),
  },
});
sessionRedisClient.connect().catch((err) => {
  console.error('Redis connection error for session store:', err);
});

const redisStore = new RedisStore({
  client: sessionRedisClient,
  prefix: 'sess:',
});

app.use(
  session({
    store: redisStore,
    secret: process.env.SESSION_SECRET || 'dev-session-secret-change-in-production',
    resave: false,
    saveUninitialized: false,
    name: 'pxp_session',
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7-day sliding TTL
    },
  })
);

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

// Verification route for session creation & persistence
app.get('/api/v1/auth/test-session', (req, res) => {
  if (!req.session.views) {
    req.session.views = 1;
  } else {
    req.session.views += 1;
  }
  res.status(200).json({
    sessionId: req.sessionID,
    views: req.session.views,
  });
});

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/products', productRoutes);
app.use('/api/v1/uploads', uploadRoutes);
app.use('/api/v1/admin/products', adminProductRoutes);
app.use('/api/v1/admin', adminRoutes);
app.use('/api/v1/contact', contactRoutes);
app.use('/api/v1/cart', cartRoutes);
app.use('/api/v1/checkout', checkoutRoutes);
app.use('/api/v1/orders', orderRoutes);
app.use('/api/v1/preflight', preflightRoutes);
app.use('/api/v1/payments', paymentRoutes);

app.listen(port as number, '0.0.0.0', () => {
  console.log(`Backend API running on port ${port}`);
});
