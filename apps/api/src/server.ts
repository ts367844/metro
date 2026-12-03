import { createApp } from './app.js';
import { env } from './config/env.js';
import { startBackgroundJobs } from './jobs/scheduler.js';
import { logger } from './lib/logger.js';

const app = createApp();
const stopJobs = startBackgroundJobs();

const server = app.listen(env.PORT, () => {
  logger.info({ port: env.PORT }, 'MetroVoice Pune API listening');
});

process.on('SIGTERM', () => {
  stopJobs();
  server.close(() => process.exit(0));
});
