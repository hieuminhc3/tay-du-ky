import assert from 'node:assert/strict';
import fs from 'node:fs';
import {test} from 'node:test';
import {chapterPlan} from './chapter-plan.mjs';

// Run after npm run prerender. Simulate edits in memory, never touch project assets.
const {chapters, totalFrames} = chapterPlan();

test('chapter ranges include all cards and cover the full timeline exactly once', () => {
  let from = 0;
  for (const chapter of chapters) {
    assert.equal(chapter.first, from);
    assert.ok(chapter.last >= from);
    from = chapter.last + 1;
  }
  assert.equal(from, totalFrames);
});

test('a preview crosses the chapter boundary without changing the global frame numbers', () => {
  const cut = chapters[2].first;
  const preview = chapterPlan([cut - 11, cut + 13]);
  assert.deepEqual(preview.chapters.map(c => [c.section, c.first, c.last]), [
    [2, cut - 11, cut - 1], [3, cut, cut + 13],
  ]);
});

for (const [segment, expected] of [[51, [5]], [25, [3, 4]]]) {
  test(`voice envelope #${segment} invalidates only the affected chapters`, t => {
    const read = fs.readFileSync;
    t.mock.method(fs, 'readFileSync', (file, ...args) => {
      const raw = read(file, ...args);
      if (file !== 'src/data/audio-envelopes.json') return raw;
      const data = JSON.parse(raw);
      data[segment] = 'edited';
      return JSON.stringify(data);
    });
    const changed = chapterPlan().chapters.filter((c, i) => c.key !== chapters[i].key);
    assert.deepEqual(changed.map(c => c.section), expected);
  });
}
