import { loadAvailability, route } from './_lib/server.js';

/** Public: event settings + how many slots are already held per branch/day. */
export default route(['GET'], async (_req, res) => {
  const availability = await loadAvailability();
  res.status(200).json(availability);
});
