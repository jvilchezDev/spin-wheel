const test = require("node:test");
const assert = require("node:assert");
const { parseEntries, randomInt, shuffled, indexAtPointer, targetRotation } = require("./wheel.js");

test("parseEntries trims names and skips blank lines", () => {
  assert.deepStrictEqual(parseEntries(" Ana \r\n\n  \nTom"), ["Ana", "Tom"]);
});

test("the wheel stops on the chosen entry", () => {
  for (const count of [1, 2, 3, 7, 50, 500]) {
    let rotation = 0;
    for (let index = 0; index < count; index++) {
      const next = targetRotation(rotation, index, count, 6, 0.1 + Math.random() * 0.8);
      assert.ok(next > rotation);
      assert.strictEqual(indexAtPointer(next, count), index);
      rotation = next % (Math.PI * 2);
    }
  }
});

test("every entry has the same chance", () => {
  const hits = [0, 0, 0, 0, 0];
  for (let i = 0; i < 50000; i++) hits[randomInt(5)]++;
  hits.forEach((count) => assert.ok(Math.abs(count - 10000) < 600, `got ${count}`));
});

test("shuffled keeps every entry", () => {
  const names = ["a", "b", "b", "c"];
  assert.deepStrictEqual(shuffled(names).sort(), names);
});
