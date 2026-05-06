import { Router } from 'express';
import { addPersonalBlock, getMySchedule, removeBlock } from '../controllers/schedule.controller.js';
import protect, { restrictTo } from '../middlewares/auth.middleware.js';
import { rateLimiter } from '../middlewares/rateLimiter.middleware.js';

const scheduleRouter = Router();

scheduleRouter.use(protect)
scheduleRouter.use(restrictTo('therapist'))
scheduleRouter.use(rateLimiter)

// Schedule Management
scheduleRouter.get('/', getMySchedule);
scheduleRouter.post('/block', addPersonalBlock);
scheduleRouter.delete('/:id', removeBlock);

export default scheduleRouter;