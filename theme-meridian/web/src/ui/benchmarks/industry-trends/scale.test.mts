import assert from "node:assert/strict";
import test from "node:test";

import { createScale, nextIndex } from "./scale.ts";

test("the pointer snaps to the nearest quarter and stays inside the chart", () => {
  const scale = createScale(556, 6, [10, 20]);

  assert.equal(scale.x(1), 128);
  assert.equal(scale.nearestIndex(170), 1);
  assert.equal(scale.nearestIndex(190), 2);
  assert.equal(scale.nearestIndex(-50), 0);
  assert.equal(scale.nearestIndex(9000), 5);
});

test("a narrow chart drops labels but keeps the newest", () => {
  const scale = createScale(300, 8, [1, 2]);
  const labelled = [0, 1, 2, 3, 4, 5, 6, 7].filter(scale.showsLabel);

  assert.deepEqual(labelled, [1, 3, 5, 7]);
});

test("equal values do not break the scale", () => {
  assert.ok(Number.isFinite(createScale(500, 2, [5, 5]).y(5)));
});

test("arrow keys move between quarters, other keys are left alone", () => {
  assert.equal(nextIndex("ArrowLeft", null, 7), 5);
  assert.equal(nextIndex("ArrowRight", 6, 7), 6);
  assert.equal(nextIndex("Home", 3, 7), 0);
  assert.equal(nextIndex("Escape", 3, 7), null);
  assert.equal(nextIndex("Tab", 3, 7), undefined);
});
