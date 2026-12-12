import { isWellFormedToken } from '../shared/orders.js';
import { expireOverdue, findOrderByToken, HttpError, loadSettings, route, toPublicOrder } from './_lib/server.js';

/** Public: the private order page data, looked up by its secret token. */
export default route(['GET'], async (req, res) => {
  const token = String(req.query.token ?? '');
  if (!isWellFormedToken(token)) throw new HttpError(404, 'We could not find that order.');

  await expireOverdue();
  const row = await findOrderByToken(token);
  if (!row) throw new HttpError(404, 'We could not find that order.');

  const settings = await loadSettings();
  res.status(200).json({ order: await toPublicOrder(row, settings) });
});
