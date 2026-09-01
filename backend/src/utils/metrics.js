class MetricsRegistry {
  constructor() {
    this.counters = {
      events_received_total: 0,
      events_accepted_total: 0,
      events_rejected_total: 0,
      events_duplicate_total: 0,
      http_requests_total: 0,
      http_errors_total: 0,
      db_queries_total: 0,
      db_errors_total: 0,
      cache_hits_total: 0,
      cache_misses_total: 0,
      rate_limit_blocked_total: 0
    };
  }

  inc(metricName, val = 1) {
    if (typeof this.counters[metricName] !== 'undefined') {
      this.counters[metricName] += val;
    }
  }

  toPrometheusFormat() {
    let output = '';
    for (const [key, val] of Object.entries(this.counters)) {
      output += `# HELP pulse_track_${key} Metrics count for ${key}\n`;
      output += `# TYPE pulse_track_${key} counter\n`;
      output += `pulse_track_${key} ${val}\n\n`;
    }
    return output;
  }
}

module.exports = new MetricsRegistry();
