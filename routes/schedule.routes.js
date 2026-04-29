import { Router } from 'express';
import { addPersonalBlock, getMySchedule, removeBlock } from '../controllers/schedule.controller.js';
import protect, { restrictTo } from '../middlewares/auth.middleware.js';

const scheduleRouter = Router();

scheduleRouter.use(protect)
scheduleRouter.use(restrictTo('therapist'))

// Schedule Management
scheduleRouter.get('/', getMySchedule);
scheduleRouter.post('/block', addPersonalBlock);
scheduleRouter.delete('/:id', removeBlock);

export default scheduleRouter;