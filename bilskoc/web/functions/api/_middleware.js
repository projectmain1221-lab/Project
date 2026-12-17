// Bilskoç: her API isteğinde arka planda günlük yedeği kontrol eder (günde bir kez yedek alınır; bkz. lib/yedek.js)
import { gunlukYedek } from '../../lib/yedek.js';

export async function onRequest(context) {
  const { env } = context;
  if (env.DB && env.BILSKOC_KV) context.waitUntil(gunlukYedek(env));
  return context.next();
}
