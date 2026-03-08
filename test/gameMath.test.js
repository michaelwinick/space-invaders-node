const test = require("node:test");
const assert = require("node:assert/strict");

const {
  clamp,
  intersects,
  createAlienFormation,
  getAlienBounds
} = require("../src/gameMath");

test("clamp keeps value inside range", () => {
  assert.equal(clamp(10, 0, 5), 5);
  assert.equal(clamp(-2, 0, 5), 0);
  assert.equal(clamp(3, 0, 5), 3);
});

test("intersects detects rectangle overlap", () => {
  const a = { x: 0, y: 0, w: 20, h: 20 };
  const b = { x: 10, y: 10, w: 20, h: 20 };
  const c = { x: 50, y: 50, w: 10, h: 10 };

  assert.equal(intersects(a, b), true);
  assert.equal(intersects(a, c), false);
});

test("createAlienFormation creates row by column grid", () => {
  const aliens = createAlienFormation({
    rows: 2,
    cols: 3,
    startX: 100,
    startY: 80,
    gapX: 10,
    gapY: 8,
    alienWidth: 30,
    alienHeight: 20
  });

  assert.equal(aliens.length, 6);
  assert.deepEqual(
    aliens[0],
    {
      row: 0,
      col: 0,
      x: 100,
      y: 80,
      w: 30,
      h: 20,
      alive: true
    }
  );
  assert.equal(aliens[5].x, 180);
  assert.equal(aliens[5].y, 108);
});

test("getAlienBounds returns min and max extents for alive aliens", () => {
  const aliens = [
    { x: 20, y: 10, w: 15, h: 10, alive: true },
    { x: 50, y: 30, w: 10, h: 10, alive: true },
    { x: 100, y: 100, w: 10, h: 10, alive: false }
  ];

  assert.deepEqual(getAlienBounds(aliens), {
    minX: 20,
    maxX: 60,
    minY: 10,
    maxY: 40,
    width: 40,
    height: 30
  });
});

test("getAlienBounds returns null when no alien is alive", () => {
  const aliens = [{ x: 1, y: 1, w: 1, h: 1, alive: false }];
  assert.equal(getAlienBounds(aliens), null);
});
