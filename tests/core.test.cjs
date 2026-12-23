const assert = require('node:assert/strict');
const { test } = require('node:test');
const { adjacentAccordion, normalizeAccordion, toggleAccordion } = require('../packages/native-glass/dist/accordionState.js');
const { inViewport, sameBounds, EMPTY_BOUNDS } = require('../packages/native-glass/dist/geometry.js');
const { defaultGlassMaterial, resolveMaterial } = require('../packages/native-glass/dist/material.js');
const { budgetTier, fixedTier, initialQuality, stepQuality } = require('../packages/native-glass/dist/quality.js');

const defaultInterval = 1000 / 60;
function frames(state, values, targetMs = defaultInterval) {
  return values.reduce((quality, delta) => stepQuality(quality, delta, targetMs), state);
}

test('pills keep at most one panel open and allow it to close', () => {
  assert.deepEqual(toggleAccordion([], 'a', 'pills', true), ['a']);
  assert.deepEqual(toggleAccordion(['a'], 'b', 'pills', true), ['b']);
  assert.deepEqual(toggleAccordion(['b'], 'b', 'pills', true), []);
});

test('multiple tile selection adds and removes independent panels', () => {
  assert.deepEqual(toggleAccordion(['a'], 'b', 'tiles', true), ['a', 'b']);
  assert.deepEqual(toggleAccordion(['a', 'b'], 'a', 'tiles', true), ['b']);
  assert.deepEqual(toggleAccordion(['a'], 'b', 'tiles', false), ['b']);
});

test('controlled arrays tolerate removed items and duplicate selections', () => {
  assert.deepEqual(normalizeAccordion(['a', 'b'], ['removed', 'b', 'b', 'a'], false), ['b', 'a']);
  assert.deepEqual(normalizeAccordion(['a', 'b'], ['removed', 'b', 'a'], true), ['b']);
  assert.deepEqual(normalizeAccordion([], ['a'], true), []);
});

test('accordion navigation stops at boundaries without cycling', () => {
  const ids = ['a', 'b', 'c'];
  assert.equal(adjacentAccordion(ids, 'a', -1), undefined);
  assert.equal(adjacentAccordion(ids, 'b', -1), 'a');
  assert.equal(adjacentAccordion(ids, 'b', 1), 'c');
  assert.equal(adjacentAccordion(ids, 'c', 1), undefined);
  assert.equal(adjacentAccordion(ids, 'removed', 1), undefined);
});

test('viewport culls detached and offscreen mounts and includes its prefetch margin', () => {
  const viewport = { x: 18, y: 22, width: 320, height: 560 };
  assert.equal(inViewport(EMPTY_BOUNDS, viewport), false);
  assert.equal(inViewport({ x: 30, y: 562, width: 240, height: 45 }, viewport), true);
  assert.equal(inViewport({ x: 30, y: 581, width: 240, height: 45 }, viewport), false);
  assert.equal(inViewport({ x: -56, y: 20, width: 30, height: 45 }, viewport), false);
  assert.equal(inViewport({ x: -56, y: 20, width: 52, height: 45 }, viewport), true);
  assert.equal(sameBounds(viewport, { ...viewport }), true);
  assert.equal(sameBounds(viewport, { ...viewport, y: 23 }), false);
});

test('material handles unity index, bounded values and undefined or non-finite entries', () => {
  assert.deepEqual(resolveMaterial(), defaultGlassMaterial);
  const tint = [-2, 0.2, Number.NaN, 3];
  const actual = resolveMaterial({
    indexOfRefraction: 1, thickness: Infinity, bevel: -50, blur: 21, deformation: 0, tint,
  });
  assert.equal(actual.indexOfRefraction, 1);
  assert.equal(actual.thickness, defaultGlassMaterial.thickness);
  assert.equal(actual.bevel, 2);
  assert.equal(actual.blur, 16);
  assert.equal(actual.deformation, 0);
  assert.deepEqual(actual.tint, [0, 0.2, defaultGlassMaterial.tint[2], 1]);
  assert.deepEqual(tint, [-2, 0.2, Number.NaN, 3]);
});

test('isolated frame drops and app resume avoid lowering quality', () => {
  const state = frames(initialQuality(defaultInterval), [17, 38, 18, 17, 17, 300, 16, 17, 16]);
  assert.equal(state.tier, 2);
  assert.equal(state.slowFrames, 0);
  assert.strictEqual(stepQuality(state, NaN, defaultInterval), state);
});

test('sustained misses step down, with gradual recovery and hysteresis', () => {
  const high = initialQuality(defaultInterval);
  const stressed = frames(high, Array(17).fill(35));
  assert.equal(stressed.tier, 1);
  const saturated = frames(stressed, Array(36).fill(35));
  assert.equal(saturated.tier, 0);
  const brieflyGood = frames(saturated, Array(24).fill(16));
  assert.equal(brieflyGood.tier, 0);
  assert.equal(frames(saturated, Array(215).fill(16)).tier, 2);
  const uneven = frames(high, Array.from({ length: 60 }, (_, index) => index % 2 ? 16 : 20));
  assert.equal(uneven.tier, 2);
});

test('adaptive pressure respects frame targets, DPR and pixel budgets', () => {
  const target120 = 1000 / 120;
  assert.equal(frames(initialQuality(target120), Array(80).fill(16), target120).tier, 0);
  assert.equal(frames(initialQuality(target120), Array(80).fill(target120), target120).tier, 2);
  assert.equal(budgetTier(2, 400, 140, 2), 2);
  assert.equal(budgetTier(2, 400, 140, 3), 1);
  assert.equal(budgetTier(2, 400, 320, 3), 0);
  assert.equal(budgetTier(0, 14, 16, 1), 0);
  assert.deepEqual(['low', 'medium', 'high'].map(fixedTier), [0, 1, 2]);
});
