import { NextFunction, Request, Response } from 'express';
import { AppError } from '../../middleware/errorHandler';
import { successResponse } from '../../utils/apiResponse';
import * as ForumService from './forum.service';

export const createPost = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.tenantId || !req.user) throw new AppError('Authentication required', 401);
    const post = await ForumService.createPost(
      req.tenantId,
      {
        title: req.body.title,
        content: req.body.content,
        category: req.body.category,
      },
      req.user.id
    );
    res.status(201).json(successResponse('Post created', post));
  } catch (err) {
    next(err);
  }
};

export const getPosts = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const tenantId = req.tenantId;
    if (!tenantId) {
      return next(new AppError('Authentication required', 401));
    }
    const result = await ForumService.getPosts(
      tenantId,
      {
        page: req.query.page ? Number(req.query.page) : undefined,
        limit: req.query.limit ? Number(req.query.limit) : undefined,
        includeReplies: true,
        category: req.query.category as string | undefined,
      }
    );

    res.json(
      successResponse('Posts fetched', result.posts, {
        page: result.page || 1,
        limit: req.query.limit ? Number(req.query.limit) : 20,
        total: result.total,
        totalPages: result.totalPages,
      })
    );
  } catch (err) {
    next(err);
  }
};

export const getPost = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.tenantId) throw new AppError('Tenant context is required', 400);
    const { id } = req.params;
    if (typeof id !== 'string') throw new AppError('Post ID is required', 400);
    const post = await ForumService.getPostById(id, req.tenantId);
    res.json(successResponse('Post fetched', post));
  } catch (err) {
    next(err);
  }
};

export const createReply = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.tenantId || !req.user) throw new AppError('Authentication required', 401);
    const { id } = req.params;
    if (typeof id !== 'string') throw new AppError('Post ID is required', 400);
    const reply = await ForumService.createReply(
      id,
      req.body.content,
      req.user.id,
      req.tenantId
    );
    res.status(201).json(successResponse('Reply created', reply));
  } catch (err) {
    next(err);
  }
};

export const deletePost = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.tenantId || !req.user) throw new AppError('Authentication required', 401);
    const { id } = req.params;
    if (typeof id !== 'string') throw new AppError('Post ID is required', 400);
    await ForumService.deletePost(id, req.tenantId, req.user.id);
    res.json(successResponse('Post deleted'));
  } catch (err) {
    next(err);
  }
};

export const deleteReply = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.tenantId || !req.user) throw new AppError('Authentication required', 401);
    const { id } = req.params;
    if (typeof id !== 'string') throw new AppError('Reply ID is required', 400);
    await ForumService.deleteReply(id, req.tenantId, req.user.id);
    res.json(successResponse('Reply deleted'));
  } catch (err) {
    next(err);
  }
};