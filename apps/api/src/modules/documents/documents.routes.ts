import { Role } from '@prisma/client';
import { Router } from 'express';
import { authorize } from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validate.middleware';
import * as DocumentsController from './documents.controller';
import { createDocumentSchema, updateDocumentSchema, listDocumentsSchema } from './documents.schema';

const router = Router();

// GET /api/documents - list
router.get('/', validate(listDocumentsSchema), DocumentsController.listDocuments);

// POST /api/documents - create (manager+)
router.post('/', authorize(Role.MANAGER, Role.ADMIN, Role.SUPER_ADMIN), validate(createDocumentSchema), DocumentsController.createDocument);

// GET /api/documents/:id - get single (public or authorized)
router.get('/:id', DocumentsController.getDocument);

// PATCH /api/documents/:id - update (manager+)
router.patch('/:id', authorize(Role.MANAGER, Role.ADMIN, Role.SUPER_ADMIN), validate(updateDocumentSchema), DocumentsController.updateDocument);

// DELETE /api/documents/:id - delete (manager+)
router.delete('/:id', authorize(Role.MANAGER, Role.ADMIN, Role.SUPER_ADMIN), DocumentsController.deleteDocument);

export default router;

