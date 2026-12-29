// Wheel logic with no DOM access, so it can be tested with Node.
const TAU = Math.PI * 2;

function parseEntries(text) {
  return text.split(/\r?\n/).map((name) => name.trim()).filter(Boolean);
}

// Unbiased random integer in [0, max). Values past the last full multiple are rejected.
function randomInt(max) {
  const limit = Math.floor(2 ** 32 / max) * max;
  const buffer = new Uint32Array(1);
  do {
    crypto.getRandomValues(buffer);
  } while (buffer[0] >= limit);
  return buffer[0] % max;
}

function shuffled(list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// The pointer sits at angle 0 (right side of the wheel).
function indexAtPointer(rotation, count) {
  const angle = ((-rotation % TAU) + TAU) % TAU;
  return Math.min(count - 1, Math.floor(angle / (TAU / count)));
}

// Final rotation that leaves `index` under the pointer. `offset` (0 to 1) is the spot inside the slice.
function targetRotation(current, index, count, turns, offset) {
  const landing = -(index + offset) * (TAU / count);
  const distance = (((landing - current) % TAU) + TAU) % TAU;
  return current + turns * TAU + distance;
}

if (typeof module !== "undefined") {
  module.exports = { TAU, parseEntries, randomInt, shuffled, indexAtPointer, targetRotation };
}
