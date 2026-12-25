'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { install } = require('../CommandCenter/ConstructionHaptics.js');

function fixture({ deferred = false } = {}) {
  const listeners = new Map();
  const haptics = [];
  const calls = [];
  let now = 0;
  const sensory = { semantic(kind) { calls.push(kind); return 'original'; } };
  const page = { performance: { now: () => now }, NauvisSensory: deferred ? undefined : sensory };
  const view = {
    readyState: 'interactive', hidden: false, body: { dataset: { workspace: 'factory' } },
    addEventListener(name, callback) { listeners.set(name, callback); },
    getElementById() { return null; }
  };
  const slider = {
    value: '0', defaultValue: '0', dataset: {},
    closest: selector => selector === '#factory',
    matches: selector => selector.includes('data-project-built')
  };
  const fire = (type, { target = slider, isTrusted = true } = {}) => listeners.get(type)({ type, target, isTrusted });
  install(page, view, kind => haptics.push(kind));
  return { page, view, slider, fire, haptics, calls, sensory, time(value) { now = value; } };
}

test('selection ticks on actual construction slider changes, in either direction', () => {
  const f = fixture();
  f.fire('pointerdown');
  f.fire('input');
  f.slider.value = '1';
  f.fire('input');
  f.fire('input');
  f.slider.value = '0';
  f.fire('input');
  assert.deepEqual(f.haptics, ['selection', 'selection']);
});

test('programmatic input, cloud sync, hidden pages, and sliders outside Construction stay quiet', () => {
  const f = fixture();
  f.slider.value = '1';
  f.fire('input', { isTrusted: false });
  f.fire('input', { target: { ...f.slider, closest: () => false } });
  f.page.NauvisCloudApplying = true;
  f.fire('input');
  f.page.NauvisCloudApplying = false;
  f.view.hidden = true;
  f.slider.value = '2';
  f.fire('input');
  assert.deepEqual(f.haptics, []);
});

test('group and full-project completion use the committed semantic actions', () => {
  const f = fixture({ deferred: true });
  f.page.NauvisSensory = f.sensory;
  f.fire('DOMContentLoaded');
  assert.equal(f.sensory.semantic('complete'), 'original');
  f.fire('click');
  f.sensory.semantic('build');
  f.sensory.semantic('phase');
  f.sensory.semantic('complete');
  f.time(1001);
  f.sensory.semantic('complete');
  assert.deepEqual(f.calls, ['complete', 'build', 'phase', 'complete', 'complete']);
  assert.deepEqual(f.haptics, ['groupComplete', 'projectComplete']);
});
