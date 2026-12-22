import { stockItems } from '../shared/stock.js';
import { loadAvailability, route } from './_lib/server.js';

/**
 * Public, read-only: the items that can be limited, how many active orders use each,
 * the current limits, and paid-order counts per "branch|date" (for the per-branch caps). The back office Settings panel reads this to show the list.
 * No customer data is included.
 */
export default route(['GET', 'OPTIONS'], async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }
  const { settings, usage, booked } = await loadAvailability();
  res.status(200).json({ items: stockItems(), usage, limits: settings.stockLimits ?? {}, booked });
});
