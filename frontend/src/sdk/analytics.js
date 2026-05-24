const getAnonymousId = () => {
  let anonId = localStorage.getItem('analytics_anonymous_id');
  if (!anonId) {
    anonId = crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substring(2) + Date.now().toString(36);
    localStorage.setItem('analytics_anonymous_id', anonId);
  }
  return anonId;
};

class AnalyticsSDK {
  constructor() {
    this.apiUrl = '/api/v1';
    this.projectId = null;
    this.userId = null;
    this.anonymousId = getAnonymousId();
    this.batch = [];
    this.batchInterval = 3000;
    this.timer = null;
    this.isFlushing = false;

    if (typeof window !== 'undefined') {
      const flushOnExit = () => this.flush();
      window.addEventListener('beforeunload', flushOnExit);
      window.addEventListener('pagehide', flushOnExit);
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') this.flush();
      });
    }
  }

  init(projectId, options = {}) {
    if (!projectId || projectId === '' || projectId === 'PROJECT_ID' || projectId === 'YOUR_PROJECT_ID') {
      console.warn("Analytics skipped: no valid project public key available");
      return;
    }

    const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(projectId);
    
    if (!isUUID) {
      console.warn("Analytics skipped: no valid project public key available");
      return;
    }

    this.projectId = projectId;
    if (options.apiUrl) this.apiUrl = options.apiUrl;
    if (options.batchInterval) this.batchInterval = options.batchInterval;
    
    console.log(`[Analytics] Initialized for project: ${this.projectId}`);
  }

  identify(userId) {
    if (!this.projectId) {
      console.warn('[Analytics] SDK not initialized');
      console.trace('[Analytics] identify() called before initialization');
      return;
    }
    this.userId = userId;
    fetch(`${this.apiUrl}/track/identify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        project_id: this.projectId,
        anonymous_id: this.anonymousId,
        user_id: this.userId
      })
    })
    .then(res => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      console.log('[Analytics] Identify successful');
    })
    .catch(err => {
      console.error('[Analytics] Identify failure:', err);
    });
  }

  track(eventName, properties = {}) {
    if (!this.projectId) {
      console.warn('[Analytics] SDK not initialized');
      console.trace('[Analytics] track() called before initialization');
      return;
    }

    const event = {
      project_id: this.projectId,
      user_id: this.userId,
      anonymous_id: this.anonymousId,
      event_name: eventName,
      properties: {
        ...properties,
        page_url: window.location.href,
        user_agent: navigator.userAgent
      }
    };

    this.batch.push(event);

    if (!this.timer) {
      this.timer = setTimeout(() => this.flush(), this.batchInterval);
    }
  }

  reset() {
    this.userId = null;
    this.anonymousId = crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substring(2) + Date.now().toString(36);
    localStorage.setItem('analytics_anonymous_id', this.anonymousId);
    console.log('[Analytics] Identity reset. New anonymous_id:', this.anonymousId);
  }

  async flush() {
    if (this.batch.length === 0 || this.isFlushing) return;

    this.isFlushing = true;
    const currentBatch = [...this.batch];
    this.batch = [];
    clearTimeout(this.timer);
    this.timer = null;

    try {
      const response = await fetch(`${this.apiUrl}/track/batch`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ events: currentBatch }),
        keepalive: true
      });

      if (!response.ok) {
        if (response.status === 404) {
          console.warn('[Analytics] Backend not found (404). Running in demo mode. Event batch discarded.');
          return; // Don't re-queue if there's no backend
        }
        throw new Error('Failed to send batch');
      } else {
        console.log(`[Analytics] Successfully sent batch of ${currentBatch.length} events`);
      }
    } catch (error) {
      console.warn('[Analytics] Flush warning (Demo mode):', error.message);
      // Only re-queue if it's a network error, not a permanent 404
      if (error.message !== 'Failed to send batch') {
          this.batch = [...currentBatch, ...this.batch];
      }
    } finally {
      this.isFlushing = false;
      if (this.batch.length > 0 && !this.timer) {
        this.timer = setTimeout(() => this.flush(), this.batchInterval);
      }
    }
  }
}

export const analytics = new AnalyticsSDK();
