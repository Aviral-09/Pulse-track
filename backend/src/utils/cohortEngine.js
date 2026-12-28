/**
 * Parses a time window into a safe interval SQL string
 */
const parseTimeWindow = (tw) => {
  if (!tw || tw === 'all') return null;

  let value = '30d';
  if (typeof tw === 'object') {
    value = tw.value || '30d';
  } else {
    value = String(tw);
  }

  const amount = parseInt(value, 10) || 30;
  const unit = value.includes('h') ? 'hours' : 'days';
  return `NOW() - INTERVAL '${amount} ${unit}'`;
};

/**
 * Validates and maps property operators safely
 */
const ALLOWED_PROP_OPS = {
  'equals': '=',
  '=': '=',
  'not_equals': '!=',
  'not equals': '!=',
  '!=': '!=',
  'contains': 'ILIKE',
  'like': 'ILIKE',
  'greater_than': '>',
  'greater than': '>',
  '>': '>',
  'less_than': '<',
  'less than': '<',
  '<': '<'
};

const ALLOWED_FREQ_OPS = {
  '>=': '>=',
  '>': '>',
  '=': '=',
  '<=': '<=',
  '<': '<',
  'at_least': '>=',
  'at_most': '<='
};

/**
 * Builds a subquery for a single cohort rule safely with query parameters.
 */
const buildRuleQuery = (rule, projectId, paramOffset = 1) => {
  const {
    type = 'event_occurrence',
    event,
    event_name,
    property,
    operator: singleOp,
    value: singleVal,
    condition = 'occurred',
    operator = '>=',
    count = 1,
    time_window,
    properties = []
  } = rule;

  const targetEvent = (event || event_name || '').trim();
  if (!targetEvent) {
    throw new Error('Event name is required for cohort rule');
  }

  const params = [projectId, targetEvent];
  let pIdx = paramOffset + 2;

  let timeClause = '';
  const timeLimit = parseTimeWindow(time_window);
  if (timeLimit) {
    timeClause = `AND e.created_at >= ${timeLimit}`;
  }

  // Combine properties from single property shorthand if provided
  const ruleProps = [...properties];
  if (property) {
    ruleProps.push({ key: property, operator: singleOp || 'equals', value: singleVal });
  }

  let propClauses = [];
  ruleProps.forEach(p => {
    if (!p.key) return;
    const key = String(p.key).trim();
    const rawOp = String(p.operator || 'equals').toLowerCase().trim();
    const val = p.value !== undefined && p.value !== null ? String(p.value) : '';

    const sqlOp = ALLOWED_PROP_OPS[rawOp];
    if (!sqlOp) {
      throw new Error(`Invalid property operator: ${p.operator}`);
    }

    if (sqlOp === '=') {
      propClauses.push(`(e.properties ->> $${pIdx}) = $${pIdx + 1}`);
      params.push(key, val);
      pIdx += 2;
    } else if (sqlOp === '!=') {
      propClauses.push(`((e.properties ->> $${pIdx}) IS NULL OR (e.properties ->> $${pIdx}) != $${pIdx + 1})`);
      params.push(key, val);
      pIdx += 2;
    } else if (sqlOp === 'ILIKE') {
      propClauses.push(`(e.properties ->> $${pIdx}) ILIKE $${pIdx + 1}`);
      params.push(key, `%${val}%`);
      pIdx += 2;
    } else if (sqlOp === '>') {
      propClauses.push(`(e.properties ->> $${pIdx})::numeric > $${pIdx + 1}::numeric`);
      params.push(key, val);
      pIdx += 2;
    } else if (sqlOp === '<') {
      propClauses.push(`(e.properties ->> $${pIdx})::numeric < $${pIdx + 1}::numeric`);
      params.push(key, val);
      pIdx += 2;
    }
  });

  const propClause = propClauses.length > 0 ? `AND ${propClauses.join(' AND ')}` : '';
  const freqCount = parseInt(count, 10) || 1;
  const isFrequency = type === 'event_frequency' || freqCount > 1 || rawOpInFreq(operator);

  function rawOpInFreq(opStr) {
    const norm = String(opStr || '').toLowerCase().trim();
    return norm === 'at_least' || norm === 'at_most';
  }

  let baseSql = '';
  const validFreqOp = ALLOWED_FREQ_OPS[String(operator).toLowerCase().trim()] || '>=';

  if (isFrequency) {
    baseSql = `
      SELECT COALESCE(e.user_id::text, e.anonymous_id) AS anonymous_id
      FROM events e
      WHERE e.project_id = $${paramOffset}
        AND e.event_name = $${paramOffset + 1}
        ${timeClause}
        ${propClause}
      GROUP BY COALESCE(e.user_id::text, e.anonymous_id)
      HAVING COUNT(*) ${validFreqOp} ${freqCount}
    `;
  } else {
    baseSql = `
      SELECT DISTINCT COALESCE(e.user_id::text, e.anonymous_id) AS anonymous_id
      FROM events e
      WHERE e.project_id = $${paramOffset}
        AND e.event_name = $${paramOffset + 1}
        ${timeClause}
        ${propClause}
    `;
  }

  if (condition === 'not_occurred' || rule.match_type === 'not_exist') {
    const notSql = `
      SELECT DISTINCT COALESCE(u.user_id::text, u.anonymous_id) AS anonymous_id
      FROM events u
      WHERE u.project_id = $${paramOffset}
      EXCEPT
      (${baseSql})
    `;
    return { sql: notSql, params, nextParamIdx: pIdx };
  }

  return { sql: baseSql, params, nextParamIdx: pIdx };
};

/**
 * Builds full cohort query from definition object
 */
const buildCohortQuery = (definition, projectId, paramOffset = 1) => {
  if (!definition || typeof definition !== 'object') {
    throw new Error('Cohort definition must be an object');
  }

  let logic = (definition.logic || 'AND').toUpperCase().trim();
  if (logic !== 'OR' && logic !== 'AND') logic = 'AND';

  let rules = Array.isArray(definition.rules) ? definition.rules : null;
  if (!rules || rules.length === 0) {
    if (definition.event || definition.event_name) {
      rules = [definition];
    } else {
      throw new Error('Cohort definition must contain at least one valid rule with an event name');
    }
  }

  const allParams = [];
  let currentParamIdx = paramOffset;
  const subQueries = [];

  rules.forEach(rule => {
    const { sql, params, nextParamIdx } = buildRuleQuery(rule, projectId, currentParamIdx);
    subQueries.push(sql);
    allParams.push(...params);
    currentParamIdx = nextParamIdx;
  });

  const setOperator = logic === 'OR' ? 'UNION' : 'INTERSECT';
  const finalSql = subQueries.join(`\n${setOperator}\n`);

  return {
    sql: finalSql,
    params: allParams
  };
};

module.exports = { buildCohortQuery, buildRuleQuery, parseTimeWindow };
