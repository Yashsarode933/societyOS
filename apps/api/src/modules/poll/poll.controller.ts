import { NextFunction, Request, Response } from 'express';
import { AppError } from '../../middleware/errorHandler';
import { successResponse } from '../../utils/apiResponse';
import * as PollService from './poll.service';

export const createPoll = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.tenantId || !req.user) throw new AppError('Authentication required', 401);
    const poll = await PollService.createPoll(
      req.tenantId,
      {
        title: req.body.title,
        description: req.body.description,
        expiresAt: req.body.expiresAt ? new Date(req.body.expiresAt) : undefined,
        options: req.body.options,
      },
      req.user.id
    );
    res.status(201).json(successResponse('Poll created', poll));
  } catch (err) {
    next(err);
  }
};

export const getPolls = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const tenantId = req.tenantId;
    const user = req.user;
    if (!tenantId || !user) {
      return next(new AppError('Authentication required', 401));
    }
    const result = await PollService.getPolls(
      tenantId,
      {
        isActive: req.query.isActive === 'true' ? true : req.query.isActive === 'false' ? false : undefined,
        page: req.query.page ? Number(req.query.page) : undefined,
        limit: req.query.limit ? Number(req.query.limit) : undefined,
      },
      user.id
    );

    res.json(
      successResponse('Polls fetched', result.polls, {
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

export const getPoll = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.tenantId) throw new AppError('Tenant context is required', 400);
    const { id } = req.params;
    if (typeof id !== 'string') throw new AppError('Poll ID is required', 400);
    const poll = await PollService.getPollById(id, req.tenantId, req.user?.id);
    res.json(successResponse('Poll fetched', poll));
  } catch (err) {
    next(err);
  }
};

export const createVote = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.tenantId || !req.user) throw new AppError('Authentication required', 401);
    const { id } = req.params;
    if (typeof id !== 'string') throw new AppError('Poll ID is required', 400);
    const vote = await PollService.createVote(
      id,
      req.body.optionId,
      req.user.id,
      req.tenantId
    );
    res.status(201).json(successResponse('Vote recorded', vote));
  } catch (err) {
    next(err);
  }
};

export const updatePoll = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.tenantId || !req.user) throw new AppError('Authentication required', 401);
    const { id } = req.params;
    if (typeof id !== 'string') throw new AppError('Poll ID is required', 400);
    const poll = await PollService.updatePoll(
      id,
      req.tenantId,
      {
        isActive: req.body.isActive,
        expiresAt: req.body.expiresAt ? new Date(req.body.expiresAt) : undefined,
      },
      req.user.id
    );
    res.json(successResponse('Poll updated', poll));
  } catch (err) {
    next(err);
  }
};

export const deletePoll = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.tenantId || !req.user) throw new AppError('Authentication required', 401);
    const { id } = req.params;
    if (typeof id !== 'string') throw new AppError('Poll ID is required', 400);
    await PollService.deletePoll(id, req.tenantId, req.user.id);
    res.json(successResponse('Poll deleted'));
  } catch (err) {
    next(err);
  }
};