import { Role } from '@prisma/client';

// Define available features that can be toggled
export type FeatureFlag = 'customDomain' | 'advancedReports' | 'prioritySupport' | 'apiAccess' | 'exportData';

// Feature flag requirements: which plans have access
export const FEATURE_FLAGS_BY_PLAN: Record<FeatureFlag, Array<'FREE' | 'BASIC' | 'PRO' | 'ENTERPRISE'>> = {
  customDomain: ['ENTERPRISE'],
  advancedReports: ['BASIC', 'PRO', 'ENTERPRISE'],
  prioritySupport: ['PRO', 'ENTERPRISE'],
  apiAccess: ['ENTERPRISE'],
  exportData: ['BASIC', 'PRO', 'ENTERPRISE'],
};

// Role requirements for certain actions
export const ROLE_PERMISSIONS = {
  // Who can manage invites
  manageInvites: [Role.MANAGER, Role.ADMIN, Role.SUPER_ADMIN],
  // Who can view analytics
  viewAnalytics: [Role.MANAGER, Role.ADMIN, Role.SUPER_ADMIN],
  // Who can manage billing
  manageBilling: [Role.MANAGER, Role.ADMIN, Role.SUPER_ADMIN],
  // Who can generate reports
  generateReports: [Role.MANAGER, Role.ADMIN, Role.SUPER_ADMIN],
} as const;

// Check if a feature is available for a given plan
export const isFeatureAvailable = (feature: FeatureFlag, plan: string): boolean => {
  return FEATURE_FLAGS_BY_PLAN[feature]?.includes(plan as 'FREE' | 'BASIC' | 'PRO' | 'ENTERPRISE') ?? false;
};

// Get all features available for a plan
export const getFeaturesForPlan = (plan: string): FeatureFlag[] => {
  return Object.entries(FEATURE_FLAGS_BY_PLAN)
    .filter(([, plans]) => plans.includes(plan as 'FREE' | 'BASIC' | 'PRO' | 'ENTERPRISE'))
    .map(([feature]) => feature as FeatureFlag);
};

// Default tenant settings with features
export const getDefaultTenantSettings = (): Record<FeatureFlag, boolean> => {
  return {
    customDomain: false,
    advancedReports: false,
    prioritySupport: false,
    apiAccess: false,
    exportData: false,
  };
};

// Merge plan-based features with tenant override settings
export const getEffectiveFeatures = (
  plan: string,
  tenantSettings?: Record<string, unknown>
): Record<FeatureFlag, boolean> => {
  const planFeatures = getFeaturesForPlan(plan);
  const defaultSettings = getDefaultTenantSettings();

  // Start with plan defaults
  const effective = { ...defaultSettings };

  // Override with tenant-specific settings
  if (tenantSettings?.features) {
    Object.entries(tenantSettings.features as Record<FeatureFlag, boolean>).forEach(([key, value]) => {
      if (key in effective) {
        effective[key as FeatureFlag] = value;
      }
    });
  }

  // Ensure plan-required features are enabled
  planFeatures.forEach((feature) => {
    effective[feature] = true;
  });

  return effective;
};
