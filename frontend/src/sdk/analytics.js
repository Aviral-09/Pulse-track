const getAnonymousId = () => {
  let anonId = typeof localStorage !== 'undefined' ? localStorage.getItem('analytics_anonymous_id') : null;
  if (!anonId) {
    anonId = crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substring(2) + Date.now().toString(36);
    if (typeof localStorage !== 'undefined') localStorage.setItem('analytics_anonymous_id', anonId);
  }
  return anonId;
};

const QUEUE_STORAGE_KEY = 'analytics_pending_events';

class AnalyticsSDK {
  constructor() {
    this.apiUrl = '/api/v1';
    this.projectId = null;
    this.userId = null;
    this.anonymousId = getAnonymousId();
    this.batch = this.loadQueueFromStorage();
    this.batchInterval = 3000;
    this.timer = null;
    this.isFlushing = false;
    this.retryAttempts = 0;
    this.maxRetryAttempts = 5;

    if (typeof window !== 'undefined') {
      const flushOnExit = () => this.flush();
      window.addEventListener('beforeunload', flushOnExit);
      window.addEventListener('pagehide', flushOnExit);
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') this.flush();
      });
    }
  }

  loadQueueFromStorage() {
    if (typeof localStorage === 'undefined') return [];
    try {
      const raw = localStorage.getItem(QUEUE_STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      return [];
    }
  }

  saveQueueToStorage() {
    if (typeof localStorage === 'undefined') return;
    try {
      localStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(this.batch));
    } catch (e) {
      console.warn('[Analytics] Failed to persist queue to localStorage', e);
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

    if (this.batch.length > 0 && !this.timer) {
      this.timer = setTimeout(() => this.flush(), 1000);
    }
  }

  async identify(userId, authToken = null) {
    if (!this.projectId) {
      console.warn('[Analytics] SDK not initialized');
      return;
    }
    this.userId = userId;
    if (!authToken) return;
    await this.flush();
    return fetch(`${this.apiUrl}/track/identify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + authToken },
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
      return;
    }

    const eventId = crypto.randomUUID 
      ? crypto.randomUUID() 
      : 'evt_' + Math.random().toString(36).substring(2) + Date.now().toString(36);

    const event = {
      event_id: eventId,
      id: eventId,
      project_id: this.projectId,
      user_id: this.userId,
      anonymous_id: this.anonymousId,
      event_name: eventName,
      properties: {
        ...properties,
        page_url: typeof window !== 'undefined' ? window.location.href : '',
        user_agent: typeof navigator !== 'undefined' ? navigator.userAgent : ''
      },
      timestamp: new Date().toISOString()
    };

    this.batch.push(event);
    this.saveQueueToStorage();

    if (!this.timer && !this.isFlushing) {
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
    const currentBatch = this.batch.filter(event => event.project_id === this.batch[0].project_id).slice(0, 100);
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
        const status = response.status;

        // Non-retriable 4xx client errors: remove from queue to prevent infinite loop
        if (status >= 400 && status < 500 && status !== 429 && status !== 408 && status !== 404) {
          console.warn(`[Analytics] Non-retriable HTTP ${status} error. Removing batch from queue.`);
          this.batch = this.batch.filter(e => !currentBatch.some(cb => cb.event_id === e.event_id));
          this.saveQueueToStorage();
          this.retryAttempts = 0;
          return;
        }

        throw new Error(`HTTP ${status}`);
      }

      // Successful delivery acknowledgment (HTTP 200)
      const ackIds = new Set(currentBatch.map(e => e.event_id));
      this.batch = this.batch.filter(e => !ackIds.has(e.event_id));
      this.saveQueueToStorage();
      this.retryAttempts = 0;
            console.log(`[Analytics] Successfully delivered batch of ${currentBatch.length} events`);
      if (this.batch.length > 0) this.timer = setTimeout(() => this.flush(), this.batchInterval);
    } catch (error) {
      this.retryAttempts++;
      const backoffMs = Math.min(500 * Math.pow(2, this.retryAttempts - 1), 8000);
      console.warn(`[Analytics] Ingestion attempt ${this.retryAttempts} failed (${error.message}). Retrying in ${backoffMs}ms...`);
      
      if (this.retryAttempts >= this.maxRetryAttempts) {
        console.warn(`[Analytics] Reached max retry attempts (${this.maxRetryAttempts}). Retaining queued events in storage for next session.`);
        this.retryAttempts = 0;
        return;
      }

      this.timer = setTimeout(() => this.flush(), backoffMs);
    } finally {
      this.isFlushing = false;
    }
  }
}

export const analytics = new AnalyticsSDK();
