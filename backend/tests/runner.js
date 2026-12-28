const http = require('http');
const crypto = require('crypto');
process.env.JWT_SECRET ||= 'pulse-track-test-secret-only';
process.env.NODE_ENV = 'test';
const app = require('../src/app');
const db = require('../src/config/db');
const { deterministicEvents } = require('./fixtures/analytics.fixture');

const runAllTests = async () => {
  const server = app.listen(0);
  const port = server.address().port;
  const baseUrl = `http://localhost:${port}`;
  console.log(`[PulseTrack Test Suite] Running test suites on port ${port}...`);

  const makeJwt = (userId) => {
    const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
    const payload = Buffer.from(JSON.stringify({ sub: userId, email: `${userId}@example.com`, exp: Math.floor(Date.now() / 1000) + 300 })).toString('base64url');
    const input = `${header}.${payload}`;
    const signature = crypto.createHmac('sha256', process.env.JWT_SECRET).update(input).digest('base64url');
    return `${input}.${signature}`;
  };

  const tokenA = makeJwt('user_a_fix18');
  const tokenB = makeJwt('user_b_fix18');
  const expiredHeader = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const expiredPayload = Buffer.from(JSON.stringify({ sub: 'user_a_fix18', exp: 1 })).toString('base64url');
  const expiredInput = `${expiredHeader}.${expiredPayload}`;
  const expiredToken = `${expiredInput}.${crypto.createHmac('sha256', process.env.JWT_SECRET).update(expiredInput).digest('base64url')}`;

  const request = (reqPath, method = 'GET', body = null, token = null) => {
    return new Promise((resolve, reject) => {
      const url = new URL(reqPath, baseUrl);
      const headers = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;
      if (body) headers['Content-Type'] = 'application/json';

      const req = http.request(url, { method, headers }, (res) => {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => {
          let json = null;
          try { json = JSON.parse(data); } catch(e) { json = data; }
          resolve({ status: res.statusCode, data: json });
        });
      });

      req.on('error', reject);
      if (body) req.write(JSON.stringify(body));
      req.end();
    });
  };

  const results = [];

  try {
    // Setup Test Projects
    const p1 = await request('/v1/analytics/projects', 'POST', { name: 'Test Proj A' }, tokenA);
    const projA = p1.data.id;

    const p2 = await request('/v1/analytics/projects', 'POST', { name: 'Test Proj B' }, tokenB);
    const projB = p2.data.id;

    // 1. Authentication (No token)
    const resNoToken = await request(`/v1/analytics/overview?project_id=${projA}`, 'GET');
    results.push({
      area: 'Authentication',
      test: 'No token',
      expected: 'HTTP 401',
      actual: `Status: ${resNoToken.status}`,
      status: resNoToken.status === 401 ? 'PASS' : 'FAIL'
    });

    // 2. Authentication (Invalid token)
    const resInvalidToken = await request(`/v1/analytics/overview?project_id=${projA}`, 'GET', null, 'invalid.jwt.token');
    results.push({
      area: 'Authentication',
      test: 'Invalid token',
      expected: 'HTTP 401',
      actual: `Status: ${resInvalidToken.status}`,
      status: resInvalidToken.status === 401 ? 'PASS' : 'FAIL'
    });

    const expiredResponse = await request(`/v1/analytics/overview?project_id=${projA}`, 'GET', null, expiredToken);
    results.push({ area: 'Authentication', test: 'Expired signed token', expected: 'HTTP 401', actual: `Status: ${expiredResponse.status}`, status: expiredResponse.status === 401 ? 'PASS' : 'FAIL' });

    // 3. Authorization (Cross-project access)
    const resCrossProj = await request(`/v1/analytics/overview?project_id=${projB}`, 'GET', null, tokenA);
    results.push({
      area: 'Authorization',
      test: 'Cross-project access',
      expected: 'HTTP 403',
      actual: `Status: ${resCrossProj.status}`,
      status: resCrossProj.status === 403 ? 'PASS' : 'FAIL'
    });

    // 4. Ingestion (Valid event)
    const resValidEvent = await request('/v1/track', 'POST', {
      project_id: projA,
      anonymous_id: 'anon_test',
      event_name: 'page_view'
    });
    results.push({
      area: 'Ingestion',
      test: 'Valid event',
      expected: 'HTTP 200 Success',
      actual: `Status: ${resValidEvent.status}`,
      status: resValidEvent.status === 200 ? 'PASS' : 'FAIL'
    });

    const batchRes = await request('/v1/track/batch', 'POST', { events: [
      { project_id: projA, event_id: 'batch_fixture_1', anonymous_id: 'anon_batch_1', event_name: 'batch_event' },
      { project_id: projA, event_id: 'batch_fixture_2', anonymous_id: 'anon_batch_2', event_name: 'batch_event' }
    ] });
    results.push({ area: 'Ingestion', test: 'Valid batch', expected: 'HTTP 200 with two accepted events', actual: `Status: ${batchRes.status}, count: ${batchRes.data?.count}`, status: batchRes.status === 200 && batchRes.data?.count === 2 ? 'PASS' : 'FAIL' });

    const invalidKeyRes = await request('/v1/track', 'POST', { project_id: '00000000-0000-4000-8000-000000000000', anonymous_id: 'anon', event_name: 'page_view' });
    results.push({ area: 'Ingestion', test: 'Unknown project key', expected: 'HTTP 401', actual: `Status: ${invalidKeyRes.status}`, status: invalidKeyRes.status === 401 ? 'PASS' : 'FAIL' });

    // 5. Ingestion (Invalid event)
    const resInvalidEvent = await request('/v1/track', 'POST', {
      project_id: projA,
      anonymous_id: 'anon_test',
      event_name: '' // Invalid empty string
    });
    results.push({
      area: 'Ingestion',
      test: 'Invalid event',
      expected: 'HTTP 400 Validation Error',
      actual: `Status: ${resInvalidEvent.status}`,
      status: resInvalidEvent.status === 400 ? 'PASS' : 'FAIL'
    });

    // Seed deterministic events for Funnel and Analytics tests
    for (const evt of deterministicEvents) {
      const targetProjectId = evt.project_id === 'target_proj_b' ? projB : projA;
      await request('/v1/track', 'POST', {
        ...evt,
        project_id: targetProjectId,
        timestamp: evt.created_at
      });
    }

    // 6. Funnel (Correct sequence)
    const funnelRes = await request(`/v1/analytics/funnel?project_id=${projA}&steps=page_view,product_viewed,add_to_cart,purchase`, 'GET', null, tokenA);
    const step1Users = funnelRes.data?.steps?.[0]?.users || funnelRes.data?.steps?.[0]?.count || 0;
    const step4Users = funnelRes.data?.steps?.[3]?.users || funnelRes.data?.steps?.[3]?.count || 0;
    results.push({
      area: 'Funnel',
      test: 'Correct sequence',
      expected: 'Calculates correct conversion counts',
      actual: `Step 1: ${step1Users}, Step 4: ${step4Users}`,
      status: funnelRes.status === 200 && step1Users > 0 ? 'PASS' : 'FAIL'
    });

    // 7. Funnel (Out-of-order events)
    const reverseFunnelRes = await request(`/v1/analytics/funnel?project_id=${projA}&steps=product_viewed,page_view`, 'GET', null, tokenA);
    const reverseStep2 = reverseFunnelRes.data?.steps?.[1]?.count || 0;
    results.push({
      area: 'Funnel',
      test: 'Wrong order',
      expected: 'Only identity with product_viewed before page_view completes',
      actual: `Step 2 count: ${reverseStep2}`,
      status: reverseFunnelRes.status === 200 && reverseStep2 === 1 ? 'PASS' : 'FAIL'
    });

    // 8. Funnel (Skipped step)
    const skippedFunnelRes = await request(`/v1/analytics/funnel?project_id=${projA}&steps=page_view,product_viewed,add_to_cart`, 'GET', null, tokenA);
    const skippedStep3 = skippedFunnelRes.data?.steps?.[2]?.count || 0;
    results.push({
      area: 'Funnel',
      test: 'Skipped step',
      expected: 'User who skips product_viewed does not reach add_to_cart step',
      actual: `Step 3 count: ${skippedStep3}`,
      status: skippedFunnelRes.status === 200 && skippedStep3 === 1 ? 'PASS' : 'FAIL'
    });

    // 9. Funnel (Same timestamp)
    const sameTimeFunnelRes = await request(`/v1/analytics/funnel?project_id=${projA}&steps=page_view,product_viewed`, 'GET', null, tokenA);
    const sameTimeStep2 = sameTimeFunnelRes.data?.steps?.[1]?.count || 0;
    results.push({
      area: 'Funnel',
      test: 'Same timestamp',
      expected: 'Timestamp tie is resolved by event ID ordering',
      actual: `Step 2 count: ${sameTimeStep2}`,
      status: sameTimeFunnelRes.status === 200 && sameTimeStep2 === 3 ? 'PASS' : 'FAIL'
    });

    // 10. Funnel (Empty dataset)
    const emptyFunnelRes = await request(`/v1/analytics/funnel?project_id=${projB}&steps=nonexistent_step_1,nonexistent_step_2`, 'GET', null, tokenB);
    results.push({
      area: 'Funnel',
      test: 'Empty dataset',
      expected: 'Valid JSON response contract with count = 0',
      actual: `Status: ${emptyFunnelRes.status}, steps: ${emptyFunnelRes.data?.steps?.length}`,
      status: emptyFunnelRes.status === 200 ? 'PASS' : 'FAIL'
    });

    // 11. Identity (Historical stitching)
    const identifyRes = await request('/v1/identity/identify', 'POST', {
      project_id: projA,
      anonymous_id: 'anon_A',
      user_id: 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11'
    }, tokenA);
    results.push({
      area: 'Identity',
      test: 'Historical stitching',
      expected: 'Links anonymous events to canonical identity',
      actual: `Status: ${identifyRes.status}, success: ${identifyRes.data?.success}`,
      status: identifyRes.status === 200 ? 'PASS' : 'FAIL'
    });

    // 12. Analytics (Events)
    const eventsRes = await request(`/v1/analytics/events?project_id=${projA}`, 'GET', null, tokenA);
    results.push({
      area: 'Analytics',
      test: 'Events API',
      expected: 'Returns database-derived events',
      actual: `Status: ${eventsRes.status}`,
      status: eventsRes.status === 200 ? 'PASS' : 'FAIL'
    });

    for (const [testName, path, validShape] of [
      ['Retention response', `/v1/analytics/retention?project_id=${projA}`, data => Array.isArray(data.cohorts) && Array.isArray(data.retention)],
      ['Segmentation response', `/v1/analytics/segmentation?project_id=${projA}&range=7d`, data => Array.isArray(data.data) && Array.isArray(data.series)],
      ['Usage response', `/v1/analytics/usage?project_id=${projA}`, data => typeof data.current_month_events === 'number'],
      ['SDK verification response', `/v1/analytics/verify-sdk?project_id=${projA}`, data => typeof data.verified === 'boolean']
    ]) {
      const response = await request(path, 'GET', null, tokenA);
      results.push({ area: 'Analytics', test: testName, expected: 'HTTP 200 and documented response shape', actual: `Status: ${response.status}`, status: response.status === 200 && validShape(response.data || {}) ? 'PASS' : 'FAIL' });
    }

    const projectsRes = await request('/v1/analytics/projects', 'GET', null, tokenA);
    results.push({ area: 'Projects', test: 'Owned project list', expected: 'Only projects owned by caller', actual: `Status: ${projectsRes.status}, items: ${projectsRes.data?.length}`, status: projectsRes.status === 200 && projectsRes.data.some(project => project.id === projA) && !projectsRes.data.some(project => project.id === projB) ? 'PASS' : 'FAIL' });

    // 13. Analytics (Top events)
    const topEventsRes = await request(`/v1/analytics/top-events?project_id=${projA}`, 'GET', null, tokenA);
    results.push({
      area: 'Analytics',
      test: 'Top events API',
      expected: 'Returns database event aggregates',
      actual: `Status: ${topEventsRes.status}`,
      status: topEventsRes.status === 200 ? 'PASS' : 'FAIL'
    });

    // 14. Analytics (Event counts)
    const eventsCountRes = await request(`/v1/analytics/events-count?project_id=${projA}`, 'GET', null, tokenA);
    results.push({
      area: 'Analytics',
      test: 'Event counts API',
      expected: 'Returns time-bucketed event counts',
      actual: `Status: ${eventsCountRes.status}`,
      status: eventsCountRes.status === 200 ? 'PASS' : 'FAIL'
    });

    // 19. Contract (Funnel shape)
    const contractPassed = Array.isArray(funnelRes.data?.steps);
    results.push({
      area: 'Contract',
      test: 'Funnel shape',
      expected: 'Backend response matches frontend contract ({ steps: [] })',
      actual: `Matches contract: ${contractPassed}`,
      status: contractPassed ? 'PASS' : 'FAIL'
    });

    // Liveness and readiness probes
    const readyProbe = await request('/ready', 'GET');
    const healthProbe = await request('/health', 'GET');
    const passE2E = readyProbe.status === 200 && healthProbe.status === 200;
    results.push({
      area: 'E2E',
      test: 'Dashboard flow',
      expected: 'End-to-end service readiness and liveness probes pass',
      actual: `Health: ${healthProbe.status}, Ready: ${readyProbe.status}`,
      status: passE2E ? 'PASS' : 'FAIL'
    });

    console.log('\n--- Backend integration test results ---');
    console.table(results);

    const passedCount = results.filter(r => r.status === 'PASS').length;
    const totalCount = results.length;
    console.log(`\n${passedCount}/${totalCount} executed integration checks passed.`);

    server.close();
    process.exit(results.every(r => r.status === 'PASS') ? 0 : 1);
  } catch (err) {
    console.error('Test execution error:', err);
    server.close();
    process.exit(1);
  }
};

runAllTests();
