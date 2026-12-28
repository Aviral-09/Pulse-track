const db = require('../config/db');
const cache = require('../utils/cache');
const logger = require('../utils/logger');
const { z } = require('zod');

const identifySchema = z.object({
  project_id: z.string().uuid(),
  anonymous_id: z.string().trim().min(1, 'anonymous_id is required'),
  user_id: z.string().uuid()
});

const identify = async (req, res) => {
  try {
    const validatedData = identifySchema.parse(req.body);
    const projectId = req.projectId || validatedData.project_id;
    const anonId = validatedData.anonymous_id.trim();
    const userId = validatedData.user_id.trim();

    const result = await db.withTransaction(async (client) => {
      // Check for conflict: has this anonymous_id already been linked to a different user_id in this project?
      const conflictCheckQuery = `
        SELECT DISTINCT user_id 
        FROM events 
        WHERE project_id = $1 AND anonymous_id = $2 AND user_id IS NOT NULL
      `;
      const { rows: existingLinks } = await client.query(conflictCheckQuery, [projectId, anonId]);

      const conflictingLink = (existingLinks || []).find(r => r.user_id && String(r.user_id) !== userId);
      if (conflictingLink) {
        return { 
          conflict: true, 
          status: 409, 
          error: 'Conflict: anonymous_id is already linked to a different user_id',
          existing_user_id: conflictingLink.user_id 
        };
      }

      // Hosted events reference the identity registry. Create the identity before linking events.
      await client.query('INSERT INTO users (id) VALUES ($1) ON CONFLICT (id) DO NOTHING', [userId]);

      // Historical backfill for unassigned events
      const updateQuery = `
        UPDATE events
        SET user_id = $1
        WHERE project_id = $2 AND anonymous_id = $3 AND user_id IS NULL
      `;
      
      const resUpdate = await client.query(updateQuery, [userId, projectId, anonId]);
      const count = resUpdate.rowCount !== undefined ? resUpdate.rowCount : (resUpdate.rows ? resUpdate.rows.length : 0);

      return {
        success: true,
        anonymous_id: anonId,
        user_id: userId,
        updated: count,
        updated_events: count
      };
    });

    if (result.conflict) {
      return res.status(result.status).json({ error: result.error, existing_user_id: result.existing_user_id });
    }

    cache.invalidateProject(projectId);
    res.status(200).json(result);
  } catch (error) {
    logger.error('Identify Error:', { error: error.message, request_id: req.id });
    if (error.name === 'ZodError') {
      return res.status(400).json({ error: 'Validation Error', details: error.errors, request_id: req.id });
    }
    res.status(500).json({ error: 'Internal Server Error', request_id: req.id });
  }
};

module.exports = { identify };
