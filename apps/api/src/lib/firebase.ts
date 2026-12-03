import admin from 'firebase-admin';
import { env } from '../config/env.js';
import { logger } from './logger.js';

let initialized = false;

export function initFirebase(): void {
  if (initialized || !env.FIREBASE_SERVICE_ACCOUNT_JSON) return;
  try {
    const serviceAccount = JSON.parse(env.FIREBASE_SERVICE_ACCOUNT_JSON) as admin.ServiceAccount;
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
    });
    initialized = true;
    logger.info('Firebase Admin initialized');
  } catch (err) {
    logger.warn({ err }, 'Failed to initialize Firebase Admin; FCM disabled');
  }
}

export async function sendTopicPush(params: {
  topic: string;
  title: string;
  body: string;
  data?: Record<string, string>;
}): Promise<{ sent: boolean; messageId?: string }> {
  initFirebase();
  if (!initialized) {
    logger.info({ topic: params.topic }, 'FCM disabled; skipping push');
    return { sent: false };
  }
  const messageId = await admin.messaging().send({
    topic: params.topic,
    notification: { title: params.title, body: params.body },
    data: params.data,
  });
  return { sent: true, messageId };
}
