import { Router } from 'express';
import { getAvatar, getFile } from '../controllers/file.controller.js';
import protect from '../middlewares/auth.middleware.js';
import { rateLimiter } from '../middlewares/rateLimiter.middleware.js';

const fileRouter = Router();

// fileRouter.use(rateLimiter);

// Secure the route
fileRouter.get('/avatar/:filename', getAvatar);
fileRouter.get('/:type/:filename', protect, getFile);

export default fileRouter;