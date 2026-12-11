import { z } from 'zod';

export const updateTenantSettingsSchema = z.object({
  body: z.object({
    inviteOnly: z.boolean().optional(),
    featureFlags: z.record(z.string(), z.boolean()).optional(),
  }),
});
