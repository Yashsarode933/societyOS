import { Router } from 'express';
import { createDemoBooking } from './createDemoBooking';

const router = Router();

router.post('/demo-book', createDemoBooking);

export default router;