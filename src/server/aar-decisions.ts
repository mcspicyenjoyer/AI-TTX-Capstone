// Only new hosted prompts share these instructions. Older jobs must still
// produce exactly the prompt and output contract the facilitator reviewed.
export const strategyGuidance = `Judge the safeguard, not whether the team matched a preferred answer. Start with the business decision, the team's own words and the risk they addressed. Compare the proposed approach with the relevant objective and any explicit requirement in this evidence.
A different method, order, person or timescale is not itself a strength or a gap. Credit a concrete alternative only for protections it actually preserves. A limited service, a deliberate hold with a next check or a decision to stop can protect the same objective. Do not assume that an alternative is equivalent, or that the team had authority to waive a requirement.
Distinguish an explicit bypass or a material decision left open from a detail that was not asked, could not be assessed or was already covered. A vague, unrelated or unanswered reply does not establish that a safeguard was missing. When scope or relevance is unclear, leave it unrated and ask what the team meant, not why it failed.
Follow the same issue across updates. Keep a valid earlier safeguard unless the team changed it. Distinguish a rejected suggestion, a new decision and a condition that is still in force. Changing course is not itself a failure. A proposal to check or request permission is not proof of approval or action. Preserve uncertainty even when an observation sounds more definite than the team reply.`;

// Withhold praise for a direct instruction, never assign a negative rating
// from a word match. Leave reported speech, refusals and conditions for review.
const intent =
  /^(?:we (?:will|would|plan to|intend to|propose to)|the team (?:will|would|plans to|proposes to)|let['\u2019]s) /;
const omit = /^(?:skip|bypass|disregard|ignore|waive) /;
const proceed =
  /^(?:reopen|reconnect|resume|restart|restore|proceed|pay|release|transfer) (?:[a-z-]+ ){0,5}without (?:waiting for |obtaining |seeking )?/;
const safeguard =
  /^(?:the )?(?:required |mandatory )?(?:approval(?: check)?|permission|authori[sz]ation|verification|safety checks?|identity checks?|checks?)(?:$|[,;.!]| (?:and|then|now)\b)/;

export function directBypass(text: string) {
  for (const line of text.toLowerCase().split(/(?<=[.!?])\s+|[\r\n]+/)) {
    const sentence = line.trim().replace(/\s+/g, ' ');
    if (
      sentence.endsWith('?') ||
      /\b(?:if|unless|instead|not|never|reject|refuse|denied)\b/.test(sentence)
    )
      continue;
    const action = sentence.replace(intent, '');
    const opening = omit.exec(action) ?? proceed.exec(action);
    if (opening && safeguard.test(action.slice(opening[0].length))) return true;
  }
  return false;
}
