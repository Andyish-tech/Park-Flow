import { Router } from 'express';
import { authenticate, requireRoles } from '../../middleware/auth.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import { createUser, getUser, listUsers, updateUser, userSchemas } from './user.controller.js';

const router = Router();
router.use(authenticate);
router.get('/', requireRoles('OWNER', 'MANAGER'), validate({ query: userSchemas.list }), listUsers);
router.post('/', requireRoles('OWNER', 'MANAGER'), validate({ body: userSchemas.create }), createUser);
router.get('/:userId', requireRoles('OWNER', 'MANAGER'), validate({ params: userSchemas.id }), getUser);
router.patch('/:userId', requireRoles('OWNER', 'MANAGER'), validate({ params: userSchemas.id, body: userSchemas.update }), updateUser);
export default router;
