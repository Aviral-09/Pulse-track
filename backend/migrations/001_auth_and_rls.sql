-- Migration 001: Add project owner_id and enable Row-Level Security (RLS)

ALTER TABLE projects ADD COLUMN IF NOT EXISTS owner_id UUID;
CREATE INDEX IF NOT EXISTS idx_projects_owner_id ON projects(owner_id);

ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE events ENABLE ROW LEVEL SECURITY;
ALTER TABLE cohorts ENABLE ROW LEVEL SECURITY;
ALTER TABLE identity_merges ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS project_owner_access ON projects;
CREATE POLICY project_owner_access ON projects
    FOR ALL
    USING (auth.uid() = owner_id);

DROP POLICY IF EXISTS event_project_owner_access ON events;
CREATE POLICY event_project_owner_access ON events
    FOR ALL
    USING (project_id IN (SELECT id FROM projects WHERE owner_id = auth.uid()));

DROP POLICY IF EXISTS cohort_project_owner_access ON cohorts;
CREATE POLICY cohort_project_owner_access ON cohorts
    FOR ALL
    USING (project_id IN (SELECT id FROM projects WHERE owner_id = auth.uid()));
