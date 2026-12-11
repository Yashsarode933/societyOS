import logger from '../config/logger';

const criticalEnvVars = [
  'DATABASE_URL',
  'REDIS_URL',
  'JWT_SECRET',
  'REFRESH_TOKEN_SECRET',
];

const productionOnlyVars = [
  'SENTRY_DSN',
  'RESEND_API_KEY',
  'RAZORPAY_KEY_ID',
  'RAZORPAY_KEY_SECRET',
];

const optionalButImportantVars = [
  'FRONTEND_URL',
  'CLOUDINARY_CLOUD_NAME',
];

export const validateEnvironment = () => {
  const missing: string[] = [];
  const warnings: string[] = [];

  // Check critical variables
  for (const varName of criticalEnvVars) {
    if (!process.env[varName]) {
      missing.push(varName);
    }
  }

  // Check production-only variables
  if (process.env.NODE_ENV === 'production') {
    for (const varName of productionOnlyVars) {
      if (!process.env[varName]) {
        warnings.push(`Missing ${varName} - some features may not work`);
      }
    }

    for (const varName of optionalButImportantVars) {
      if (!process.env[varName]) {
        warnings.push(`Missing ${varName} - some features may not work properly`);
      }
    }
  }

  if (missing.length > 0) {
    logger.error({
      message: `Missing critical environment variables: ${missing.join(', ')}`,
    });
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }

  if (warnings.length > 0) {
    for (const warning of warnings) {
      logger.warn({ message: warning });
    }
  }

  logger.info({ message: 'Environment validation passed', warnings });
};

// Export list of critical vars for startup validation
export const getCriticalEnvVars = () => [...criticalEnvVars];
export const getAllEnvVars = () => ({
  critical: criticalEnvVars,
  production: [...productionOnlyVars, ...optionalButImportantVars],
});
