import { prisma } from '../../config/db';
import { AppError } from '../../middleware/errorHandler';
import { EmailTemplateType } from '@prisma/client';

// Default templates for each email type
const DEFAULT_TEMPLATES: Record<EmailTemplateType, { name: string; subject: string; htmlContent: string; variables: string[] }> = {
  WELCOME: {
    name: 'Welcome Email',
    subject: 'Welcome to SocietyOS - Verify your email',
    htmlContent: `<h2>Welcome, {{name}}!</h2>
<p>Your email verification OTP is:</p>
<h1 style="letter-spacing: 8px; color: #4F46E5;">{{otp}}</h1>
<p>This OTP expires in 10 minutes.</p>`,
    variables: ['name', 'otp'],
  },
  PASSWORD_RESET: {
    name: 'Password Reset',
    subject: 'Reset your SocietyOS password',
    htmlContent: `<h2>Hi {{name}},</h2>
<p>Click the button below to reset your password. This link expires in 1 hour.</p>
<a href="{{resetUrl}}" style="background:#4F46E5;color:white;padding:12px 24px;border-radius:6px;text-decoration:none;">Reset Password</a>`,
    variables: ['name', 'resetUrl'],
  },
  PAYMENT_REMINDER: {
    name: 'Payment Reminder',
    subject: 'Maintenance due: INR {{amount}}',
    htmlContent: `<h2>Hi {{name}},</h2>
<p>Your maintenance payment of <strong>INR {{amount}}</strong> is due on <strong>{{dueDate}}</strong>.</p>
<p>Please log in to SocietyOS to pay online.</p>`,
    variables: ['name', 'amount', 'dueDate'],
  },
  PAYMENT_RECEIPT: {
    name: 'Payment Receipt',
    subject: 'Payment Receipt: INR {{amount}} - SocietyOS',
    htmlContent: `<h2>Thank you for your payment, {{name}}!</h2>
<p>We have successfully received your payment for the following item:</p>
<table style="width:100%; border-collapse: collapse; margin-top: 15px;">
  <tr style="background-color: #f3f4f6;">
    <th style="padding: 8px; text-align: left; border: 1px solid #e5e7eb;">Description</th>
    <th style="padding: 8px; text-align: right; border: 1px solid #e5e7eb;">Amount</th>
  </tr>
  <tr>
    <td style="padding: 8px; border: 1px solid #e5e7eb;">{{description}}</td>
    <td style="padding: 8px; text-align: right; border: 1px solid #e5e7eb;"><strong>INR {{amount}}</strong></td>
  </tr>
</table>
<p style="margin-top: 20px; font-size: 12px; color: #6b7280;">Transaction Reference: {{transactionId}}</p>
<p style="margin-top: 10px; font-size: 12px; color: #6b7280;">A PDF receipt is attached to this email for your records.</p>`,
    variables: ['amount', 'description', 'transactionId', 'name'],
  },
  INVITE: {
    name: 'Invitation',
    subject: 'Invitation to join {{societyName}} on SocietyOS',
    htmlContent: `<h2>You're invited to join {{societyName}}!</h2>
{{#if customMessage}}<p>{{customMessage}}</p>{{/if}}
<p>Please click the button below to accept the invitation and set up your account:</p>
<a href="{{inviteUrl}}" style="background:#4F46E5;color:white;padding:12px 24px;border-radius:6px;text-decoration:none;display:inline-block;">Accept Invitation</a>
<p style="margin-top: 20px; font-size: 12px; color: #6b7280;">This invitation expires in 7 days. If you didn't expect this invitation, you can safely ignore this email.</p>`,
    variables: ['societyName', 'inviteUrl', 'customMessage', 'name'],
  },
  ANNOUNCEMENT: {
    name: 'Announcement',
    subject: '{{title}}',
    htmlContent: `<h2>{{title}}</h2>
<p>{{content}}</p>
<p style="margin-top: 20px; font-size: 12px; color: #6b7280;">Posted by: {{authorName}}</p>`,
    variables: ['title', 'content', 'authorName'],
  },
};

// Render template with variables
export const renderTemplate = (
  templateContent: string,
  variables: Record<string, string | number | boolean | undefined>
): string => {
  let rendered = templateContent;

  // Handle conditional blocks {{#if variable}}...{{/if}}
  rendered = rendered.replace(/\{\{#if\s+(\w+)\}\}([\s\S]*?)\{\{\/if\}\}/g, (_, varName, content) => {
    if (variables[varName] && String(variables[varName]).trim()) {
      return content;
    }
    return '';
  });

  // Replace variables {{variable}}
  rendered = rendered.replace(/\{\{(\w+)\}\}/g, (_, varName) => {
    const value = variables[varName];
    return value !== undefined ? String(value) : '';
  });

  return rendered;
};

// Get template for a tenant and type (returns custom template or default)
export const getEmailTemplate = async (
  tenantId: string,
  type: EmailTemplateType
): Promise<{ name: string; subject: string; htmlContent: string; variables: string[] } | null> => {
  const customTemplate = await prisma.emailTemplate.findUnique({
    where: {
      tenantId_type: {
        tenantId,
        type,
      },
    },
  });

  if (customTemplate) {
    return {
      name: customTemplate.name,
      subject: customTemplate.subject,
      htmlContent: customTemplate.htmlContent,
      variables: customTemplate.variables,
    };
  }

  return DEFAULT_TEMPLATES[type] || null;
};

// Get all templates for a tenant
export const getTenantTemplates = async (tenantId: string) => {
  const customTemplates = await prisma.emailTemplate.findMany({
    where: { tenantId },
    orderBy: { type: 'asc' },
  });

  const templateMap = new Map(customTemplates.map((t) => [t.type, t]));

  return Object.entries(DEFAULT_TEMPLATES).map(([type, defaultTemplate]) => {
    const custom = templateMap.get(type as EmailTemplateType);
    return {
      id: custom?.id,
      type: type as EmailTemplateType,
      name: custom?.name || defaultTemplate.name,
      subject: custom?.subject || defaultTemplate.subject,
      htmlContent: custom?.htmlContent || defaultTemplate.htmlContent,
      variables: custom?.variables || defaultTemplate.variables,
      isActive: custom?.isActive ?? true,
      isCustom: !!custom,
    };
  });
};

// Create or update template
export const upsertEmailTemplate = async (data: {
  tenantId: string;
  type: EmailTemplateType;
  name: string;
  subject: string;
  htmlContent: string;
  variables?: string[];
}) => {
  return prisma.emailTemplate.upsert({
    where: {
      tenantId_type: {
        tenantId: data.tenantId,
        type: data.type,
      },
    },
    create: {
      tenantId: data.tenantId,
      type: data.type,
      name: data.name,
      subject: data.subject,
      htmlContent: data.htmlContent,
      variables: data.variables || [],
    },
    update: {
      name: data.name,
      subject: data.subject,
      htmlContent: data.htmlContent,
      variables: data.variables || [],
    },
  });
};

// Delete custom template (resets to default)
export const deleteEmailTemplate = async (tenantId: string, type: EmailTemplateType) => {
  return prisma.emailTemplate.deleteMany({
    where: { tenantId, type },
  });
};

// Initialize default templates for a tenant
export const initializeTenantTemplates = async (tenantId: string) => {
  const existing = await prisma.emailTemplate.findMany({
    where: { tenantId },
  });

  if (existing.length > 0) return;

  for (const [type, template] of Object.entries(DEFAULT_TEMPLATES)) {
    await prisma.emailTemplate.create({
      data: {
        tenantId,
        type: type as EmailTemplateType,
        name: template.name,
        subject: template.subject,
        htmlContent: template.htmlContent,
        variables: template.variables,
        isActive: true,
      },
    });
  }
};

// Get template preview with sample data
export const getTemplatePreview = async (
  tenantId: string,
  type: EmailTemplateType,
  customData?: {
    name?: string;
    subject?: string;
    htmlContent?: string;
  }
): Promise<{ subject: string; htmlContent: string }> => {
  const template = await getEmailTemplate(tenantId, type);

  if (!template) {
    throw new AppError('Template not found', 404);
  }

  const sampleVariables: Record<string, string> = {
    name: 'John Doe',
    otp: '123456',
    resetUrl: 'https://example.com/reset?token=sample',
    amount: '5000',
    dueDate: '2024-12-31',
    societyName: 'Green Valley Apartments',
    inviteUrl: 'https://example.com/invites/accept?token=sample',
    customMessage: 'Welcome to our society!',
    description: 'Monthly Maintenance Fee',
    transactionId: 'txn_123456',
    title: 'Society Meeting Notice',
    content: 'Dear residents, we have an important meeting scheduled.',
    authorName: 'Society Manager',
  };

  return {
    subject: customData?.subject || renderTemplate(template.subject, sampleVariables),
    htmlContent: customData?.htmlContent || renderTemplate(template.htmlContent, sampleVariables),
  };
};
