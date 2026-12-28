// Run against a dedicated disposable PostgreSQL database with all migrations applied.
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const url = new URL(process.env.DATABASE_URL || 'postgresql://invalid/invalid');
if (url.pathname !== '/pulse_audit' || !['localhost','127.0.0.1'].includes(url.hostname)) {
  throw new Error('Use a local, dedicated pulse_audit database only.');
}
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'pulse-audit-isolated-test';
const app = require('../src/app');
const db = require('../src/config/db');

function token(sub) {
  const payload = [{ alg: 'HS256', typ: 'JWT' }, { sub, exp: Math.floor(Date.now()/1000)+600 }];
  const data = payload.map(item => Buffer.from(JSON.stringify(item)).toString('base64url')).join('.');
  return data + '.' + crypto.createHmac('sha256', process.env.JWT_SECRET).update(data).digest('base64url');
}

async function run() {
  const server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  const base = 'http://127.0.0.1:' + server.address().port;
  const owner = token(crypto.randomUUID());
  const outsider = token(crypto.randomUUID());
  let checks = 0;
  async function request(path, status, method = 'GET', body, auth = owner) {
    const response = await fetch(base + '/api' + path, {
      method, headers: {'Content-Type':'application/json', ...(auth ? {Authorization:'Bearer '+auth} : {})},
      ...(body ? {body:JSON.stringify(body)} : {})
    });
    const data = await response.json();
    assert.equal(response.status, status, method + ' ' + path + ': ' + JSON.stringify(data));
    checks++;
    console.log('PASS', method, path.split('?')[0], status);
    return data;
  }
  try {
    await request('/health', 200);
    await request('/ready', 200);
    const a = await request('/v1/analytics/projects', 201, 'POST', {name:'Dummy store',product_type:'ecommerce'});
    const b = await request('/v1/analytics/projects', 201, 'POST', {name:'Separate workspace'}, outsider);
    const query = '?project_id=' + a.id;
    const overview = '/v1/analytics/overview' + query;
    await request(overview, 401,'GET',undefined,null);
    await request(overview, 403,'GET',undefined,outsider);
    assert.equal((await request(overview,200)).total_events,0);
    const uid = crypto.randomUUID();
    const make = (name,offset,project=a.public_key,user=null) => ({
      project_id:project, event_id:crypto.randomUUID(), anonymous_id:'test-anonymous',
      user_id:user, event_name:name, properties:{source:'synthetic',amount:42},
      timestamp:new Date(Date.now()-60000+offset).toISOString()
    });
    const first=make('page_view',0);
    await request('/v1/track',200,'POST',first,null);
    await request('/v1/track',200,'POST',first,null);
    const cart=make('add_to_cart',1000), purchase=make('purchase_completed',2000,a.public_key,uid);
    await request('/v1/track/batch',200,'POST',{events:[cart,purchase]},null);
    await request('/v1/track/batch',400,'POST',{events:[cart,make('other',3000,b.public_key)]},null);
    await request('/v1/track/identify',200,'POST',{project_id:a.id,anonymous_id:'test-anonymous',user_id:uid});
    const report=await request(overview,200);
    assert.equal(report.total_events,3);assert.equal(report.unique_users,1);
    const funnel=await request('/v1/analytics/funnel'+query+'&steps=page_view,add_to_cart,purchase_completed',200);
    assert.deepEqual(funnel.steps.map(step=>step.count),[1,1,1]);
    assert.equal((await request('/v1/analytics/verify-sdk'+query,200)).verified,true);
    assert.equal((await request('/v1/analytics/events'+query,200)).length,3);
    await request('/v1/analytics/top-events'+query,200);
    await request('/v1/analytics/events-count'+query,200);
    await request('/v1/analytics/retention'+query,200);
    const segmented=await request('/v1/analytics/segmentation'+query+'&property_key=source&property_value=synthetic',200);
    assert.equal(segmented.data.reduce((sum,row)=>sum+row.events,0),3);
    const definition={rules:[{event:'purchase_completed'}]};
    const cohort=await request('/v1/cohorts',201,'POST',{project_id:a.id,name:'Purchasers',definition});
    const preview=await request('/v1/cohorts/preview',200,'POST',{project_id:a.id,definition});
    assert.equal(preview.count,1);
    await request('/v1/cohorts'+query,200);
    await request('/v1/cohorts/preview'+query,400,'POST',{project_id:b.id,definition});
    await request('/v1/analytics/projects/'+a.id+'/config',200,'PATCH',{enabled_modules:['events','funnel']});
    await request('/v1/analytics/projects/'+b.id+'/config'+query,400,'PATCH',{enabled_modules:['events']});
    await request('/v1/cohorts/'+cohort.id,403,'DELETE',undefined,outsider);
    await request('/v1/cohorts/'+cohort.id,200,'DELETE');
    await request('/v1/analytics/usage'+query,200);
    console.log('PASSED: '+checks+' real PostgreSQL HTTP checks; 3 unique events, 1 user, 100% funnel completion.');
  } finally {
    server.close();
    await db.closePool();
  }
}
run().catch(error=>{console.error(error.message);process.exitCode=1;});
