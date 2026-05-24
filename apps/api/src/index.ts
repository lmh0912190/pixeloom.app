import Fastify from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import redis from './services/redis.js';
import { mosaicRoutes } from './routes/mosaic.js';
import { advertiserRoutes } from './routes/advertiser.js';
import { themeRoutes } from './routes/themes.js';
import { adminRoutes } from './routes/admin.js';
import { startNightlyBatch } from './cron/nightlyBatch.js';

const PORT = Number(process.env.PORT || 3001);
const IS_DEV = process.env.NODE_ENV !== 'production';

const app = Fastify({
  logger: IS_DEV
    ? { transport: { target: 'pino-pretty', options: { colorize: true } } }
    : true,
});

await app.register(cors, {
  origin: process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
  credentials: true,
});

await app.register(helmet, {
  contentSecurityPolicy: false, // CSP handled by Nginx in production
});

await app.register(rateLimit, {
  global: false,
  redis,
});

await app.register(mosaicRoutes);
await app.register(advertiserRoutes);
await app.register(themeRoutes);
await app.register(adminRoutes);

app.get('/health', async () => ({ status: 'ok', ts: new Date().toISOString() }));

await app.listen({ port: PORT, host: '0.0.0.0' });
app.log.info(`API listening on port ${PORT}`);

startNightlyBatch();
