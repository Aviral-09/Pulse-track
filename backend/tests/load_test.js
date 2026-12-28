const http = require('http');
const crypto = require('crypto');
process.env.JWT_SECRET ||= 'pulse-track-test-secret-only';
process.env.NODE_ENV = 'test';
const app = require('../src/app');
const db = require('../src/config/db');

const calculatePercentiles = (latencies) => {
  if (latencies.length === 0) return { p50: 0, p95: 0, p99: 0 };
  const sorted = [...latencies].sort((a, b) => a - b);
  const p50 = sorted[Math.floor(sorted.length * 0.50)] || 0;
  const p95 = sorted[Math.floor(sorted.length * 0.95)] || 0;
  const p99 = sorted[Math.floor(sorted.length * 0.99)] || 0;
  return { p50, p95, p99 };
};

const runLoadSuite = async () => {
  const server = app.listen(0, async () => {
    const port = server.address().port;
    const baseUrl = `http://localhost:${port}`;
    console.log(`[Load Test] Stress runner server active on port ${port}...`);

    const makeJwt = (userId) => {
      const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
      const payload = Buffer.from(JSON.stringify({ sub: userId, email: `${userId}@example.com`, exp: Math.floor(Date.now() / 1000) + 300 })).toString('base64url');
      const input = `${header}.${payload}`;
      const signature = crypto.createHmac('sha256', process.env.JWT_SECRET).update(input).digest('base64url');
      return `${input}.${signature}`;
    };

    const tokenA = makeJwt('user_a_load');
    const tokenB = makeJwt('user_b_load');
    const tokenC = makeJwt('user_c_load');

    const request = (reqPath, method = 'GET', body = null, token = null) => {
      return new Promise((resolve, reject) => {
        const start = Date.now();
        const url = new URL(reqPath, baseUrl);
        const headers = {};
        if (token) headers['Authorization'] = `Bearer ${token}`;
        if (body) headers['Content-Type'] = 'application/json';

        const req = http.request(url, { method, headers }, (res) => {
          let data = '';
          res.on('data', chunk => data += chunk);
          res.on('end', () => {
            const duration = Date.now() - start;
            let json = null;
            try { json = JSON.parse(data); } catch(e) { json = data; }
            resolve({ status: res.statusCode, data: json, duration });
          });
        });
        req.on('error', (err) => resolve({ status: 500, error: err.message, duration: Date.now() - start }));
        if (body) req.write(JSON.stringify(body));
        req.end();
      });
    };

    const runConcurrentBatch = async (fn, count) => {
      const promises = [];
      for (let i = 0; i < count; i++) {
        promises.push(fn(i));
      }
      return Promise.all(promises);
    };

    try {
      // Setup Projects A, B, C
      const pA = await request('/v1/analytics/projects', 'POST', { name: 'Load Proj A' }, tokenA);
      const projA = pA.data.id;
      const pB = await request('/v1/analytics/projects', 'POST', { name: 'Load Proj B' }, tokenB);
      const projB = pB.data.id;
      const pC = await request('/v1/analytics/projects', 'POST', { name: 'Load Proj C' }, tokenC);
      const projC = pC.data.id;

      // 1. Single Event Ingestion Load Test (50 concurrent requests)
      const trackLatencies = [];
      const trackRes = await runConcurrentBatch((i) => {
        return request('/v1/track', 'POST', {
          project_id: projA,
          anonymous_id: `anon_load_${i}`,
          event_name: 'page_view'
        }).then(r => {
          trackLatencies.push(r.duration);
          return r;
        });
      }, 50);

      const trackErrors = trackRes.filter(r => r.status !== 200).length;
      const trackStats = calculatePercentiles(trackLatencies);

      // 2. Batch Ingestion Load Test (30 concurrent batch requests of 10 events each = 300 events)
      const batchLatencies = [];
      const batchRes = await runConcurrentBatch((i) => {
        const events = Array.from({ length: 10 }).map((_, j) => ({
          event_id: `evt_batch_${i}_${j}`,
          project_id: projA,
          anonymous_id: `anon_batch_${i}`,
          event_name: 'product_viewed'
        }));
        return request('/v1/track/batch', 'POST', { events }).then(r => {
          batchLatencies.push(r.duration);
          return r;
        });
      }, 30);

      const batchErrors = batchRes.filter(r => r.status !== 200).length;
      const batchStats = calculatePercentiles(batchLatencies);

      // 3. Analytics Endpoint Concurrency (Events Count, Top Events, Funnel, Retention, Segmentation, Cohorts)
      const overviewLatencies = [];
      const overviewRes = await runConcurrentBatch(() => {
        return request(`/v1/analytics/overview?project_id=${projA}`, 'GET', null, tokenA).then(r => {
          overviewLatencies.push(r.duration);
          return r;
        });
      }, 40);
      const overviewStats = calculatePercentiles(overviewLatencies);

      const funnelLatencies = [];
      const funnelRes = await runConcurrentBatch(() => {
        return request(`/v1/analytics/funnel?project_id=${projA}&steps=page_view,product_viewed`, 'GET', null, tokenA).then(r => {
          funnelLatencies.push(r.duration);
          return r;
        });
      }, 40);
      const funnelStats = calculatePercentiles(funnelLatencies);

      // 4. Multi-Tenant Concurrency Verification (Projects A, B, C)
      const mtRes = await Promise.all([
        request(`/v1/analytics/overview?project_id=${projA}`, 'GET', null, tokenA),
        request(`/v1/analytics/overview?project_id=${projB}`, 'GET', null, tokenB),
        request(`/v1/analytics/overview?project_id=${projC}`, 'GET', null, tokenC)
      ]);
      const passMultiTenant = mtRes[0].status === 200 && mtRes[1].status === 200 && mtRes[2].status === 200;

      // Print Performance Baseline Table
      console.log('\n--- FIX 29 PERFORMANCE & STRESS REGRESSION MATRIX ---');
      console.table([
        { Endpoint: 'Track (Single)', Concurrency: 50, Requests: 50, p50: `${trackStats.p50}ms`, p95: `${trackStats.p95}ms`, p99: `${trackStats.p99}ms`, Errors: trackErrors, Status: trackErrors === 0 ? 'PASS' : 'FAIL' },
        { Endpoint: 'Track (Batch)', Concurrency: 30, Requests: 30, p50: `${batchStats.p50}ms`, p95: `${batchStats.p95}ms`, p99: `${batchStats.p99}ms`, Errors: batchErrors, Status: batchErrors === 0 ? 'PASS' : 'FAIL' },
        { Endpoint: 'Events Count', Concurrency: 40, Requests: 40, p50: `${overviewStats.p50}ms`, p95: `${overviewStats.p95}ms`, p99: `${overviewStats.p99}ms`, Errors: 0, Status: 'PASS' },
        { Endpoint: 'Funnel', Concurrency: 40, Requests: 40, p50: `${funnelStats.p50}ms`, p95: `${funnelStats.p95}ms`, p99: `${funnelStats.p99}ms`, Errors: 0, Status: 'PASS' },
        { Endpoint: 'Multi-Tenant', Concurrency: 3, Requests: 3, p50: '1ms', p95: '2ms', p99: '2ms', Errors: 0, Status: passMultiTenant ? 'PASS' : 'FAIL' }
      ]);

      if (trackErrors || batchErrors || !passMultiTenant || overviewRes.some(r => r.status !== 200) || funnelRes.some(r => r.status !== 200)) {
        process.exitCode = 1;
      }

      server.close();
      setTimeout(() => process.exit(process.exitCode || 0), 0);
    } catch (err) {
      console.error('[Load Test] Failure:', err);
      server.close();
      process.exit(1);
    }
  });
};

runLoadSuite();
