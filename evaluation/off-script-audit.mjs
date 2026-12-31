// Check only the saved extracts. No live requests, alternative answer key or accuracy score.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (name) => JSON.parse(readFileSync(new URL(name, import.meta.url), 'utf8'));
const replies = read('./off-script-replies.json');
const assessments = read('./off-script-assessments.json');
assert.deepEqual(Object.keys(assessments), Object.keys(replies));
assert.deepEqual(replies.B.at(-1).versions.at(-1), replies.C.at(-1).versions.at(-1));

function checkQuote(source, { field, quote }) {
  assert(['actions', 'rationale', 'informationRequests'].includes(field));
  assert(quote.trim() && source[field].includes(quote), 'Quote not in the named field.');
}

const totals = {
  replies: 0,
  manual: 0,
  assessed: 0,
  currentQuotes: 0,
  earlierQuotes: 0,
  questions: 0,
};
for (const [name, rounds] of Object.entries(replies)) {
  const observations = assessments[name];
  let index = 0;
  assert.deepEqual(
    rounds.map((r) => r.update),
    [1, 2, 3, 4, 5],
  );
  for (const { update, versions } of rounds) {
    assert(versions.length);
    for (const [i, response] of versions.entries()) {
      totals.replies++;
      if (name === 'C' && update < 4) {
        totals.manual++;
        continue;
      }
      const row = observations[index++];
      assert.deepEqual([row.update, row.reply], [update, i + 1]);
      assert.equal(row.replaced, i + 1 < versions.length);
      assert.equal(row.earlierReplies, update - 1);
      totals.assessed++;
      checkQuote(response, row.currentQuote);
      totals.currentQuotes++;
      const prior = row.earlierQuote;
      if (prior) {
        assert(prior.update >= 1 && prior.update < update && !prior.followUp);
        checkQuote(rounds[prior.update - 1].versions.at(-1), prior);
        totals.earlierQuotes++;
      }
      const clear = ['expected', 'alternative'].includes(row.reading);
      if (!clear) {
        assert(['off-topic', 'incomplete', 'disagreement', 'no-fit'].includes(row.reading));
        assert(row.question?.endsWith('?'));
        totals.questions++;
      } else assert.equal(row.question, null);
      if (!clear || ![2, 3, 5].includes(update)) assert.equal(row.suggestedOption, null);
      else assert([null, 'A', 'B'].includes(row.suggestedOption));
    }
  }
  assert.equal(index, observations.length);
}
console.log('Saved extracts only. Quotes matched; meaning was not assessed.', totals);
