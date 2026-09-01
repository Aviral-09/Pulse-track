# Production Alert Definitions & Operational Targets

## Operational SLO Targets (Initial Targets)
- **API Availability Target**: >= 99.9% HTTP 2xx/3xx response rate
- **API Latency Target (p95)**: <= 500ms
- **Event Ingestion Success Target**: >= 99.9% accepted batch rate
- **Database Connection Pool**: 0 pool exhaustion errors

## Configured Alert Thresholds

| Alert Name | Metric Condition | Threshold | Severity | Recommended Action |
| --- | --- | --- | --- | --- |
| **HighServerErrorRate** | `http_errors_total / http_requests_total` | > 1% over 5m | Critical | Inspect structured error logs for `request_id` correlation |
| **HighApiLatency** | `p95(http_request_duration_ms)` | > 500ms over 5m | Warning | Check PostgreSQL slow query logs and index performance |
| **DatabaseReadinessFailure** | `pulse_track_db_errors_total` | > 0 over 1m | Critical | Verify PostgreSQL connection pool and instance liveness |
| **HighIngestionRejection** | `events_rejected_total / events_received_total` | > 5% over 5m | Warning | Inspect SDK payload format and Zod schema validation logs |
| **ReadinessProbe503** | `/ready` status == 503 | Active | Critical | Check database connectivity and graceful shutdown status |
