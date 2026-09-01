/**
 * Deterministic Test Dataset Fixtures for PulseTrack
 * Controlled users A, B, C, D, E, F with reproducible events.
 */

const baseTime = Date.now() - 3600 * 1000;

const deterministicEvents = [
  // User A: Complete funnel in exact order (page_view -> product_viewed -> add_to_cart -> purchase)
  { event_id: 'evt_a1', anonymous_id: 'anon_A', event_name: 'page_view', created_at: new Date(baseTime + 1000).toISOString() },
  { event_id: 'evt_a2', anonymous_id: 'anon_A', event_name: 'product_viewed', created_at: new Date(baseTime + 2000).toISOString() },
  { event_id: 'evt_a3', anonymous_id: 'anon_A', event_name: 'add_to_cart', created_at: new Date(baseTime + 3000).toISOString() },
  { event_id: 'evt_a4', anonymous_id: 'anon_A', event_name: 'purchase', created_at: new Date(baseTime + 4000).toISOString() },

  // User B: Incomplete funnel (page_view -> product_viewed only)
  { event_id: 'evt_b1', anonymous_id: 'anon_B', event_name: 'page_view', created_at: new Date(baseTime + 1100).toISOString() },
  { event_id: 'evt_b2', anonymous_id: 'anon_B', event_name: 'product_viewed', created_at: new Date(baseTime + 2100).toISOString() },

  // User C: Out-of-order events (product_viewed before page_view)
  { event_id: 'evt_c1', anonymous_id: 'anon_C', event_name: 'product_viewed', created_at: new Date(baseTime + 500).toISOString() },
  { event_id: 'evt_c2', anonymous_id: 'anon_C', event_name: 'page_view', created_at: new Date(baseTime + 1200).toISOString() },

  // User D: Skipped step (page_view -> add_to_cart directly)
  { event_id: 'evt_d1', anonymous_id: 'anon_D', event_name: 'page_view', created_at: new Date(baseTime + 1300).toISOString() },
  { event_id: 'evt_d2', anonymous_id: 'anon_D', event_name: 'add_to_cart', created_at: new Date(baseTime + 3300).toISOString() },

  // User E: Same-timestamp event tie-breaker test
  { event_id: 'evt_e1', anonymous_id: 'anon_E', event_name: 'page_view', created_at: new Date(baseTime + 5000).toISOString() },
  { event_id: 'evt_e2', anonymous_id: 'anon_E', event_name: 'product_viewed', created_at: new Date(baseTime + 5000).toISOString() },

  // User F: Project B (Isolated tenant)
  { project_id: 'target_proj_b', event_id: 'evt_f1', anonymous_id: 'anon_F', event_name: 'page_view', created_at: new Date(baseTime + 1000).toISOString() }
];

module.exports = {
  baseTime,
  deterministicEvents
};
