import { expireOverdue, HttpError, route } from './_lib/server.js';

/** Vercel Cron (daily backstop). Orders are also expired lazily on every read. */
export default route(['GET'], async (req, res) => {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.authorization !== `Bearer ${secret}`) {
    throw new HttpError(401, 'Unauthorized.');
  }
  const expired = await expireOverdue();
  res.status(200).json({ expired });
});
