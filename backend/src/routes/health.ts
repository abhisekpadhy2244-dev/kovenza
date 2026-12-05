import { Router } from 'express';
import { env } from '../config/env';
import { prisma } from '../config/prisma';
import { asyncHandler } from '../utils/asyncHandler';

export const healthRouter = Router();

healthRouter.get('/', (_req, res) => {
  res.json({ status: 'ok', service: 'kovenza-api', time: new Date().toISOString() });
});

healthRouter.get(
  '/ready',
  asyncHandler(async (_req, res) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      res.json({ status: 'ok', database: 'up' });
    } catch {
      res.status(503).json({ status: 'error', database: 'down' });
    }
  }),
);

// Temporary tool for tuning TRUST_PROXY after deployment. Off unless IP_DEBUG=true.
// It only shows the caller their own address. Switch it off again when you are done.
if (env.IP_DEBUG === 'true') {
  healthRouter.get('/ip', (req, res) => {
    res.set('Cache-Control', 'no-store');
    res.json({ ip: req.ip, forwardedFor: req.get('x-forwarded-for') ?? null });
  });
}