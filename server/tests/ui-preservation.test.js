/* UI preservation tests — read-only checks that detect unintended changes
 * to the existing interface. They never edit a UI file.
 * Run: node --test server/tests/ui-preservation.test.js
 *
 * 1. SHA-256 snapshot: the shipped internal UI/source files must be byte-identical
 *    to tests/ui-preservation.snapshot.json (recorded 2026-11-11 from main
 *    commit dc5d42d; the assessment-engine.js hash was updated 2026-11-12
 *    in a reviewed commit when the engine was intentionally extended to
 *    v1.1.0 — new GAA definitions only, no existing definition changed;
 *    the THE PROGRAM OS.html hash was updated 2026-11-14 in a reviewed
 *    commit when the obsolete Assessments prototype content was removed
 *    under Marcus's decision §14 — the only authorized HTML edit so far.
 *    The public homepage revamp (2026-12-03) moved the loader from
 *    index.html to app.html; index.html is now the public homepage and
 *    app.html carries the preservation hash instead. THE PROGRAM OS.html
 *    itself remains byte-identical.) Any edit —
 *    intentional or accidental — fails loudly and must be reviewed,
 *    never silently absorbed.
 * 2. Structural presence: the modes and surfaces the owner listed as
 *    must-preserve still exist in the prototype source.
 * 3. No backend/billing code leaked into the UI files: reservations and
 *    payments live in server/, not in the HTML.
 */
'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..', '..');
const snapshot = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'ui-preservation.snapshot.json'), 'utf8'));

test('UI files are byte-identical to the preservation snapshot', () => {
  for (const [file, expected] of Object.entries(snapshot)) {
    const actual = crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, file))).digest('hex');
    assert.equal(actual, expected, `${file} changed! If intentional, update the snapshot with a reviewed commit; if not, revert.`);
  }
});

test('all owner-listed modes and surfaces still exist in the prototype', () => {
  const html = fs.readFileSync(path.join(ROOT, 'THE PROGRAM OS.html'), 'utf8');
  const app = fs.readFileSync(path.join(ROOT, 'app.html'), 'utf8');
  for (const needle of [
    'Director', 'Coach', 'Athlete', 'Program Builder', 'Training Library',
    'THE LAB', 'Assessments', 'function boot(', 'draftSession',
    'function vSessions', 'function vCohorts', 'function vAthletes',
    'function vBuilder', 'function vLibrary', 'function vLab',
    'function coachSession', 'function athleteApp',
  ]) assert.ok(html.includes(needle), `missing from THE PROGRAM OS.html: ${needle}`);
  assert.ok(app.includes('THE%20PROGRAM%20OS.html'), 'app.html still loads the prototype');
  assert.ok(app.includes('launch60-overrides.js'), 'app.html still loads overrides');
  assert.ok(app.includes('field-tested-drills.js'), 'app.html still loads field-tested drills');
  // Phase 2 wiring (reviewed 2026-11-14): app.html also loads the
  // assessment transport adapter + UI module before boot(). The
  // prototype file itself is never edited; the UI module wraps
  // vAssess/vAthlete at runtime.
  assert.ok(app.includes('assessment-ui/assessment-client.js'), 'app.html loads the assessment transport adapter');
  assert.ok(app.includes('assessment-ui/assessment-ui.js'), 'app.html loads the assessment UI module');
  assert.ok(app.includes('AssessmentUI.createAssessmentUI'), 'app.html installs the assessment UI before boot');
  // SaaS frontend wiring (reviewed 2026-11-20): app.html also loads
  // the SaaS transport adapter + UI module before boot(). The
  // prototype file itself is never edited; the SaaS module wraps
  // vDashboard/vCoach/vAthleteMode/vAthlete at runtime. The
  // loader hash was updated in the reviewed snapshot commit for
  // this loader-only change (old d4ae39d9…, new 2e437ce2…).
  assert.ok(app.includes('saas-ui/saas-client.js'), 'app.html loads the SaaS transport adapter');
  assert.ok(app.includes('saas-ui/saas-ui.js'), 'app.html loads the SaaS UI module');
  assert.ok(app.includes('SaasUI.createSaasUI'), 'app.html installs the SaaS UI before boot');
  // Production auth wiring (reviewed 2026-11-26): the loader also
  // loads the Supabase Auth client (+ its gitignored config) before
  // boot(), detects localhost, and passes { dev, auth } to both UIs
  // so the dev "View as" switcher exists only on localhost. The
  // loader hash was updated in the reviewed snapshot commit for
  // this loader-only change (old 2e437ce2…, new 60ea056c…).
  assert.ok(app.includes('saas-ui/supabase-config.js'), 'app.html loads the Supabase client config');
  assert.ok(app.includes('saas-ui/supabase-auth.js'), 'app.html loads the Supabase Auth client');
  assert.ok(app.includes('dev:__isLocal'), 'app.html passes localhost detection to the UIs');
  assert.ok(app.includes('auth:__auth'), 'app.html passes the Auth client to the UIs');
});

test('no reservation, billing, or backend code leaked into UI files', () => {
  const html = fs.readFileSync(path.join(ROOT, 'THE PROGRAM OS.html'), 'utf8');
  for (const forbidden of ['reserve_seat', 'waitlist', 'price_cents', 'operational_audit_events', 'ReservationEngine']) {
    assert.ok(!html.includes(forbidden), `UI file must not contain backend symbol: ${forbidden}`);
  }
  // The prototype mentions pricing exactly once, inside its DECISIONS register
  // ('$149 / $179 memberships' as an ASSUMPTION) — that is a note, not billing.
  // There is no checkout, price display, or payment flow in the UI.
  assert.equal((html.match(/\$149/g) || []).length, 1, 'pricing appears only in the decisions register');
  assert.ok(!html.includes('checkout') && !html.includes('Stripe') && !html.includes('payment'), 'no billing flow in the UI');
});
