function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function intersects(a, b) {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
}

function createAlienFormation({
  rows,
  cols,
  startX,
  startY,
  gapX,
  gapY,
  alienWidth,
  alienHeight
}) {
  const aliens = [];
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      aliens.push({
        row,
        col,
        x: startX + col * (alienWidth + gapX),
        y: startY + row * (alienHeight + gapY),
        w: alienWidth,
        h: alienHeight,
        alive: true
      });
    }
  }
  return aliens;
}

function getAlienBounds(aliens) {
  const aliveAliens = aliens.filter((alien) => alien.alive);
  if (aliveAliens.length === 0) {
    return null;
  }

  const minX = Math.min(...aliveAliens.map((alien) => alien.x));
  const maxX = Math.max(...aliveAliens.map((alien) => alien.x + alien.w));
  const minY = Math.min(...aliveAliens.map((alien) => alien.y));
  const maxY = Math.max(...aliveAliens.map((alien) => alien.y + alien.h));

  return {
    minX,
    maxX,
    minY,
    maxY,
    width: maxX - minX,
    height: maxY - minY
  };
}

module.exports = {
  clamp,
  intersects,
  createAlienFormation,
  getAlienBounds
};
