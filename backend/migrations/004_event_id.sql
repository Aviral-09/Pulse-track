-- SDK deliveries carry a stable event ID. Null preserves historical events.
ALTER TABLE events ADD COLUMN IF NOT EXISTS event_id TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS idx_events_project_event_id ON events(project_id, event_id);