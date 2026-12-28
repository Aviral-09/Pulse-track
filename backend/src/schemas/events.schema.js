const { z } = require('zod');

const eventSchema = z.object({
  project_id: z.string().uuid(),
  event_id: z.string().optional().nullable(),
  id: z.string().optional().nullable(),
  user_id: z.string().uuid().optional().nullable(),
  anonymous_id: z.string().trim().min(1).max(255),
  event_name: z.string().trim().min(1).max(255),
  properties: z.record(z.string(), z.unknown()).optional().default({}),
  timestamp: z.string().datetime().optional()
});

const batchEventSchema = z.object({
  events: z.array(eventSchema).min(1).max(100)
});

module.exports = {
  eventSchema,
  batchEventSchema
};
