import { Router } from 'express';
import { canWrite } from '../auth.js';
import { field, has, wrap } from '../http.js';
import { campaignSummary, dashboard, setSetting } from '../stats.js';

/** Dashboard numbers and the two campaign figures admins set by hand. */
const router = Router();

router.get(
  '/dashboard',
  wrap(async (req, res) => {
    res.json(await dashboard(req.db));
  })
);

router.get(
  '/campaign',
  wrap(async (req, res) => {
    res.json({ summary: await campaignSummary(req.db) });
  })
);

router.patch(
  '/campaign',
  canWrite,
  wrap(async (req, res) => {
    if (has(req.body, 'target')) {
      await setSetting(req.db, 'campaign_target', field.amount(req.body, 'target', { label: 'Campaign target' }), req.user.id);
    }
    if (has(req.body, 'openingBalance')) {
      await setSetting(
        req.db,
        'opening_balance',
        field.amount(req.body, 'openingBalance', { label: 'Opening balance', min: 0 }),
        req.user.id
      );
    }
    res.json({ summary: await campaignSummary(req.db) });
  })
);

export default router;
