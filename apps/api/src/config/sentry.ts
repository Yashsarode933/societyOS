import * as Sentry from '@sentry/node';

let initialized = false;

export const initSentry = () => {
  if (initialized || !process.env.SENTRY_DSN) return;

  Sentry.init({
    dsn: process.env.SENTRY_DSN,
    environment: process.env.NODE_ENV || 'development',
    tracesSampleRate: Number(process.env.SENTRY_TRACES_SAMPLE_RATE || 0.1),
  });
  initialized = true;
};

// Helper to capture and alert on critical errors
export const captureErrorWithAlert = (error: Error, context?: Record<string, unknown>) => {
  if (process.env.SENTRY_DSN) {
    Sentry.captureException(error, {
      tags: {
        alert_level: 'critical',
        manual_capture: 'true',
      },
      contexts: context ? { custom: context } : undefined,
    });
  }
};

// Helper to capture custom events with alerting
export const captureEventWithAlert = (message: string, level: 'fatal' | 'error' | 'warning' = 'error', context?: Record<string, unknown>) => {
  if (process.env.SENTRY_DSN) {
    Sentry.captureEvent({
      message: message,
      level,
      tags: {
        alert_level: level === 'fatal' || level === 'error' ? 'critical' : 'warning',
      },
      contexts: context ? { custom: context } : undefined,
      timestamp: Date.now(),
    });
  }
};

export default Sentry;
