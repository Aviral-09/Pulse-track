-- Migration 002: Database Indexing & Query Performance Optimization

-- 1. Sequential Funnel, Retention, and Event Ordering Composite Index
CREATE INDEX IF NOT EXISTS idx_events_project_anon_created_id 
ON events (project_id, anonymous_id, created_at, id);

-- 2. Optimized JSONB GIN Index for Segmentation and Cohort Property Filtering
CREATE INDEX IF NOT EXISTS idx_events_properties_jsonb_path 
ON events USING GIN (properties jsonb_path_ops);

-- 3. Highly Selective Partial Index for Identity Stitching Historical Backfill
CREATE INDEX IF NOT EXISTS idx_events_project_anon_unassigned 
ON events (project_id, anonymous_id) 
WHERE user_id IS NULL;

-- 4. User ID Composite Index for Multi-Tenant Authenticated User Analytics
CREATE INDEX IF NOT EXISTS idx_events_project_user_created 
ON events (project_id, user_id, created_at);
