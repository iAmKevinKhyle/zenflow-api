import { Router } from 'express';
import { getFile } from '../controllers/file.controller.js';
import protect from '../middlewares/auth.middleware.js';
import { rateLimiter } from '../middlewares/rateLimiter.middleware.js';

const fileRouter = Router();

fileRouter.use(protect);
fileRouter.use(rateLimiter);

// Secure the route
fileRouter.get('/:type/:filename', getFile);

export default fileRouter;