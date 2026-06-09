import { Router } from 'express';
import { successResponse } from '../../utils/apiResponse';

const router = Router();

router.get('/', (_req, res) => {
  res.json(successResponse('Documents module will be implemented in Phase 5', []));
});

export default router;

