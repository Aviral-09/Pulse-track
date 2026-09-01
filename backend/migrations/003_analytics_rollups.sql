-- Migration 003: Analytics Pre-Aggregation Rollup Table

CREATE TABLE IF NOT EXISTS analytics_event_daily (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    event_date DATE NOT NULL,
    event_name TEXT NOT NULL,
    event_count INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE (project_id, event_date, event_name)
);

CREATE INDEX IF NOT EXISTS idx_analytics_event_daily_proj_date 
ON analytics_event_daily (project_id, event_date DESC);
