/* Public homepage / app-entry route tests.
 * Static checks only: no network, no Supabase, no secrets.
 * Run: node --test server/tests/public-homepage.test.js
 */
'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..', '..');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
const index = read('index.html');
const app = read('app.html');
const homepage = read('homepage.html');
const prospect = read('prospect.html');

test('root is the canonical public homepage with brand and audience pathways', () => {
  for (const needle of [
    '<link rel="canonical" href="./">',
    'PLAY WITH PURPOSE.',
    'Assessment-driven athletic development',
    'remote athletes, coaches, teams, academies, organizations, and in-person training athletes',
    'role="tablist"',
    'id="panel-athletes"',
    'id="panel-coaches"',
    'id="panel-organizations"',
    'id="panel-in-person"',
    'href="./app.html"',
    'class="skip"',
    'prefers-reduced-motion',
  ]) assert.ok(index.includes(needle), `homepage missing: ${needle}`);
});

test('homepage communicates accurate method, capabilities, sports, and limits', () => {
  for (const needle of [
    'standardized 8-test GAA battery',
    '28-day',
    '130 movement games',
    'coach-authored',
    'completions',
    'goals, feedback, and trend charts',
    'multi-coach',
    'roster bands',
    'organization overview',
    'athlete and coach approval',
    'guardian consent',
    'private by default',
    'revocable private links',
    'recruitment contacts',
    'Soccer',
    'Baseball',
    'Basketball',
    'Football',
    'Flag football',
    'not yet field-validated',
    'coach-recorded measurements only',
    'not norms, percentiles, rankings, diagnoses',
    'scores never auto-prescribe',
  ]) assert.ok(index.toLowerCase().includes(needle.toLowerCase()), `homepage missing capability/limit: ${needle}`);
});

test('membership preview is complete and honest about launch state', () => {
  for (const needle of [
    'Athlete Free', '$0',
    'Athlete Remote', '$14.99', '$149',
    'Coach Starter', '$29', '$290', 'Up to 15 athletes',
    'Coach Pro', '$79', '$790', 'Up to 50 athletes',
    'Team / Academy', '$199', '$1,990', 'Up to 150 athletes',
    'Academy Scale', '$349', '$3,490', 'Up to 400 athletes',
    '10× monthly',
    'Planned 14-day trial structure',
    '$149',
    'full platform access included',
    'no double billing',
    'Online registration and checkout are not active yet',
    'final pricing requires approval before launch',
    'activated through The Program, a coach, or an organization invitation',
  ]) assert.ok(index.includes(needle), `membership preview missing: ${needle}`);

  for (const forbidden of [
    'Test mode',
    'X-Dev-Role',
    'X-Dev-User',
    '/api/saas/plans',
    'Create account',
    'Create a free athlete account',
    'Start a coach trial',
    'Subscribe',
    'Start free',
    'checkout is live',
    'instant access',
  ]) assert.ok(!index.includes(forbidden), `homepage must not claim or load: ${forbidden}`);
});

test('app.html preserves localhost loader and gates production on a mapped role', () => {
  for (const needle of [
    'THE%20PROGRAM%20OS.html',
    'launch60-overrides.js',
    'launch60-corrections.js',
    'field-tested-drills.js',
    'saas-ui/supabase-config.js',
    'saas-ui/supabase-auth.js',
    'assessment-ui/assessment-client.js',
    'assessment-ui/assessment-ui.js',
    'saas-ui/saas-client.js',
    'saas-ui/saas-ui.js',
    'dev:__isLocal',
    'auth:__auth',
    'if(__isLocal){await bootApp();return;}',
    '__auth.isConfigured()',
    '__auth.ensureFreshSession()',
    'window.SupabaseAuth.roleForUser(user)',
    '__auth.signInWithPassword(email,password)',
    'no Program role is linked',
    'Production sign-in is unavailable',
    'server, API, and RLS authorization remain the',
  ]) assert.ok(app.includes(needle), `app entry missing: ${needle}`);

  const initAt = app.indexOf('async function init()');
  const gateAt = app.indexOf('__auth.ensureFreshSession()', initAt);
  const bootAfterGateAt = app.indexOf('await bootApp()', gateAt);
  assert.ok(initAt >= 0 && gateAt > initAt && bootAfterGateAt > gateAt,
    'production session/role gate is checked before booting the OS');
});

test('homepage.html is only a canonical redirect and prospect links use new routes', () => {
  assert.ok(homepage.includes('<link rel="canonical" href="./">'));
  assert.ok(homepage.includes('window.location.replace(\'./\')'));
  assert.ok(homepage.length < 1000, 'homepage.html stays a small redirect, not a duplicate implementation');
  assert.ok(prospect.includes('href="./">About The Program'));
  assert.ok(prospect.includes('href="./app.html">Open the app'));
  assert.ok(!prospect.includes('href="./homepage.html"'));
  assert.ok(!prospect.includes('href="./index.html"'));
});
