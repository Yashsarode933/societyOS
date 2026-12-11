import { NextFunction, Request, Response } from 'express';
import { AppError } from '../../middleware/errorHandler';
import { successResponse } from '../../utils/apiResponse';
import * as TemplateService from './template.service';
import { EmailTemplateType } from '@prisma/client';

// Get all email templates for the tenant
export const getTemplates = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.tenantId) throw new AppError('Tenant context is required', 400);

    const templates = await TemplateService.getTenantTemplates(req.tenantId);
    res.json(successResponse('Email templates fetched', templates));
  } catch (err) {
    next(err);
  }
};

// Get a specific email template
export const getTemplate = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.tenantId) throw new AppError('Tenant context is required', 400);

    const type = req.params.type as EmailTemplateType;
    const template = await TemplateService.getEmailTemplate(req.tenantId, type);

    if (!template) {
      throw new AppError('Template not found', 404);
    }

    res.json(successResponse('Email template fetched', template));
  } catch (err) {
    next(err);
  }
};

// Create or update an email template
export const upsertTemplate = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.tenantId) throw new AppError('Tenant context is required', 400);
    if (!req.user) throw new AppError('Authentication required', 401);

    // Only MANAGER and above can manage templates
    if (req.user.role !== 'MANAGER' && req.user.role !== 'ADMIN' && req.user.role !== 'SUPER_ADMIN') {
      throw new AppError('Insufficient permissions', 403);
    }

    const type = req.params.type as EmailTemplateType;
    const { name, subject, htmlContent, variables } = req.body;

    const template = await TemplateService.upsertEmailTemplate({
      tenantId: req.tenantId,
      type,
      name,
      subject,
      htmlContent,
      variables,
    });

    res.json(successResponse('Email template saved', template));
  } catch (err) {
    next(err);
  }
};

// Get template preview
export const previewTemplate = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.tenantId) throw new AppError('Tenant context is required', 400);

    const type = req.params.type as EmailTemplateType;
    const customData = req.body;

    const preview = await TemplateService.getTemplatePreview(req.tenantId, type, customData);
    res.json(successResponse('Template preview generated', preview));
  } catch (err) {
    next(err);
  }
};

// Delete/reset template to default
export const resetTemplate = async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.tenantId) throw new AppError('Tenant context is required', 400);
    if (!req.user) throw new AppError('Authentication required', 401);

    // Only MANAGER and above can manage templates
    if (req.user.role !== 'MANAGER' && req.user.role !== 'ADMIN' && req.user.role !== 'SUPER_ADMIN') {
      throw new AppError('Insufficient permissions', 403);
    }

    const type = req.params.type as EmailTemplateType;
    await TemplateService.deleteEmailTemplate(req.tenantId, type);

    res.json(successResponse('Template reset to default'));
  } catch (err) {
    next(err);
  }
};
