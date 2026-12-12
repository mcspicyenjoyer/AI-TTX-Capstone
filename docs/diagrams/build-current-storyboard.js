// Run through Figma's use_figma API in the existing storyboard file, not Node.js.
// One-time refresh: retain the public link and archive the previous native layers.
const pageName = '13 December 2026 - ClassHub exercise';
const page = await figma.getNodeByIdAsync('13:2');
if (!page || page.type !== 'PAGE' || page.name !== '10 November 2026 - Implemented workflow') {
  throw new Error('Check the storyboard page before updating. This migration runs once.');
}
await figma.setCurrentPageAsync(page);
const current = await figma.getNodeByIdAsync('13:3');
if (
  !current ||
  current.type !== 'FRAME' ||
  current.parent?.id !== page.id ||
  page.children.length !== 1 ||
  current.width !== 3344 ||
  current.layoutMode !== 'VERTICAL' ||
  current.children.map((item) => item.id).join(',') !==
    '13:4,13:5,13:6,13:7,13:8,13:189,13:357,13:518'
) {
  throw new Error('Existing figure changed. Inspect its contents before refreshing.');
}
const created = [];
const mutated = [];
const keep = (node) => {
  created.push(node.id);
  return node;
};
const palette = {
  ink: '#202b2d',
  muted: '#526862',
  green: '#256b50',
  pale: '#e2f0e8',
  background: '#f5f7f7',
  line: '#d8e0de',
  white: '#ffffff',
  amber: '#7a5a1c',
  amberBg: '#fbf4e2',
  blue: '#2c5480',
  blueBg: '#e3ecf6',
};
const paint = (hex) => ({
  type: 'SOLID',
  color: {
    r: parseInt(hex.slice(1, 3), 16) / 255,
    g: parseInt(hex.slice(3, 5), 16) / 255,
    b: parseInt(hex.slice(5, 7), 16) / 255,
  },
});
for (const style of ['Regular', 'Medium', 'Semi Bold', 'Bold']) {
  await figma.loadFontAsync({ family: 'Inter', style });
}

function stack(parent, name, width, gap = 12, background, direction = 'VERTICAL') {
  const node = keep(figma.createAutoLayout(direction));
  node.name = name;
  node.resize(width, 1);
  node.primaryAxisSizingMode = direction === 'VERTICAL' ? 'AUTO' : 'FIXED';
  node.counterAxisSizingMode = direction === 'VERTICAL' ? 'FIXED' : 'AUTO';
  node.itemSpacing = gap;
  node.fills = background ? [paint(background)] : [];
  node.clipsContent = false;
  parent.appendChild(node);
  return node;
}
function text(parent, value, size = 16, style = 'Regular', color = palette.ink, width) {
  const node = keep(figma.createText());
  node.name = value.split('\n')[0].slice(0, 70);
  node.fontName = { family: 'Inter', style };
  node.fontSize = size;
  node.lineHeight = { unit: 'PERCENT', value: 140 };
  node.letterSpacing = { unit: 'PIXELS', value: 0 };
  node.fills = [paint(color)];
  node.characters = value;
  node.resize(width ?? parent.width - parent.paddingLeft - parent.paddingRight, 1);
  parent.appendChild(node);
  node.textAutoResize = 'HEIGHT';
  return node;
}
function pad(node, amount) {
  node.paddingTop = amount;
  node.paddingRight = amount;
  node.paddingBottom = amount;
  node.paddingLeft = amount;
}
function band(parent, value, tone = 'green') {
  const bg = tone === 'amber' ? palette.amberBg : tone === 'blue' ? palette.blueBg : palette.pale;
  const fg = tone === 'amber' ? palette.amber : tone === 'blue' ? palette.blue : palette.green;
  const node = stack(parent, value, parent.width - parent.paddingLeft - parent.paddingRight, 0, bg);
  pad(node, 12);
  text(node, value, 15, 'Medium', fg);
  return node;
}
function field(parent, label, value, lines = 1) {
  const width = parent.width - parent.paddingLeft - parent.paddingRight;
  const group = stack(parent, label, width, 5);
  text(group, label, 13, 'Semi Bold');
  const input = stack(group, label + ' value', width, 0, palette.white);
  input.strokes = [paint(palette.line)];
  input.strokeWeight = 1;
  input.cornerRadius = 4;
  pad(input, 10);
  text(input, value || ' ', 15, 'Regular');
  if (lines > 1) {
    input.resize(width, Math.max(input.height, lines * 22 + 20));
    input.primaryAxisSizingMode = 'FIXED';
  }
  return group;
}
function actions(parent, labels, primary = 0) {
  const width = parent.width - parent.paddingLeft - parent.paddingRight;
  const row = stack(parent, 'Actions', width, 10, undefined, 'HORIZONTAL');
  for (const [index, label] of labels.entries()) {
    const button = stack(
      row,
      label,
      Math.min(width, Math.max(130, label.length * 8.5 + 32)),
      0,
      index === primary ? palette.green : palette.white,
    );
    pad(button, 10);
    button.cornerRadius = 4;
    if (index !== primary) button.strokes = [paint(palette.line)];
    text(button, label, 14, 'Semi Bold', index === primary ? palette.white : palette.ink);
  }
  return row;
}
function tabs(parent, labels, selected) {
  const width = parent.width - parent.paddingLeft - parent.paddingRight;
  const row = stack(parent, 'Tabs', width, 8, undefined, 'HORIZONTAL');
  const each = (width - (labels.length - 1) * 8) / labels.length;
  for (const label of labels) {
    const tab = stack(row, label, each, 0, label === selected ? palette.pale : undefined);
    pad(tab, 8);
    text(
      tab,
      label,
      14,
      label === selected ? 'Semi Bold' : 'Regular',
      label === selected ? palette.green : palette.muted,
    );
  }
}
function entry(parent, title, detail, status) {
  const width = parent.width - parent.paddingLeft - parent.paddingRight;
  const row = stack(parent, title, width, 5);
  row.paddingTop = 10;
  row.paddingBottom = 10;
  text(row, title, 16, 'Semi Bold');
  if (detail) text(row, detail, 14, 'Regular', palette.muted);
  if (status) text(row, status, 13, 'Medium', palette.green);
}
const root = stack(page, 'ClassHub storyboard in progress', 3344, 28, '#edf2f1');
root.x = current.x + current.width + 200;
root.y = current.y;
pad(root, 64);
text(root, 'TTX Platform / Can ClassHub reopen?', 44, 'Bold');
text(
  root,
  'Merlion Education   /   Technical tabletop exercise   /   13 December 2026',
  22,
  'Medium',
  palette.green,
);
text(
  root,
  'Read left to right. These are editable examples from a synthetic exercise, not screenshots or an assessment of readiness. Facilitators and participants sign in separately.',
  18,
  'Regular',
  palette.muted,
);
text(root, 'PREPARE   01-04             RUN   05-07             REVIEW   08-09', 17, 'Semi Bold');
const screens = [];
let row;
function screen(number, title, nav, heading, subtitle, note, participant = false) {
  if ((number - 1) % 3 === 0)
    row = stack(root, 'Storyboard row ' + Math.ceil(number / 3), 3216, 48, undefined, 'HORIZONTAL');
  const panel = stack(row, number + ' / ' + title, 1040, 12);
  text(panel, String(number).padStart(2, '0') + ' / ' + title, 23, 'Semi Bold');
  const shell = stack(panel, 'Editable screen - ' + title, 1040, 0, palette.white);
  shell.strokes = [paint(palette.line)];
  shell.strokeWeight = 1;
  const header = stack(shell, 'Application header', 1040, 8, palette.white, 'HORIZONTAL');
  pad(header, 18);
  text(header, 'TTX Platform', 20, 'Semi Bold', palette.ink, 704);
  text(header, participant ? 'Local demo' : 'Demo facilitator', 15, 'Medium', palette.muted, 250);
  const body = stack(shell, 'Workspace', 1040, 0, palette.background, 'HORIZONTAL');
  if (!participant) {
    const sidebar = stack(body, 'Navigation', 180, 16, '#eef3f2');
    pad(sidebar, 16);
    text(sidebar, 'WORKSPACE', 11, 'Semi Bold', palette.muted);
    for (const name of [
      'Organisation sources',
      'Organisation profile',
      'Prepare the exercise',
      'Exercises',
    ]) {
      const item = stack(sidebar, name, 148, 0, name === nav ? palette.pale : undefined);
      pad(item, 8);
      text(
        item,
        name,
        14,
        name === nav ? 'Semi Bold' : 'Regular',
        name === nav ? palette.green : palette.muted,
      );
    }
    sidebar.resize(180, 740);
    sidebar.primaryAxisSizingMode = 'FIXED';
  }
  const main = stack(body, 'Content', participant ? 1040 : 860, 14);
  pad(main, 24);
  text(main, heading, 27, 'Semi Bold');
  text(main, subtitle, 14, 'Regular', palette.muted);
  screens.push({
    number,
    title,
    panelId: panel.id,
    screenId: shell.id,
    contentId: main.id,
    shell,
    main,
  });
  text(panel, note, 16, 'Regular', palette.muted);
  return main;
}

const prepare = 'Prepare the exercise';
const steps = ['Profile', 'Scenario', 'Business impact', 'Briefing', 'Exercise updates'];
const recordTabs = ['Debrief', 'Records', 'After-action review'];
const situation = 'Merlion Education: shared files unavailable';
const proposal =
  'Hold normal use. IT should show the restore checks. Operations and front desk would reconcile paper attendance and authorised collection details. Only the Director should decide on reopening after those checks.';
let main = screen(
  1,
  'Start with two documents',
  'Organisation sources',
  'Organisation sources',
  'Merlion Education   /   Source review draft',
  'The facilitator checks each source. AI suggestions are optional and use all imported sources in this draft.',
);
tabs(main, ['Sources (2)', 'People and resources', 'Statements', 'Review'], 'Sources (2)');
entry(main, 'Network diagram', 'Merlion Education   /   PDF');
entry(main, 'Incident response plan', 'Merlion Education   /   Version 1.2   /   PDF');
text(main, 'Add a source', 19, 'Semi Bold');
tabs(main, ['Document', 'Written account'], 'Document');
field(main, 'Document type', 'Network diagram');
band(main, 'This demo uses synthetic exercise documents only.', 'blue');
actions(main, ['Import source', 'Suggest items with AI']);

main = screen(
  2,
  'Check the profile',
  'Organisation profile',
  'Organisation profile',
  'Merlion Education   /   Confirmed profile',
  'Accepting a target does not make it a tested result. The profile selector changes what is displayed, not which version will be used for generation.',
);
tabs(main, ['Profile review', 'Activity'], 'Profile review');
text(main, 'Attendance and authorised pick-up', 21, 'Semi Bold');
entry(
  main,
  'ClassHub office server',
  'The centre relies on its shared files for attendance and collection records.',
  'Network diagram',
);
entry(
  main,
  'Time to resume the service',
  'The plan sets a four-hour target. The exercise does not measure recovery time.',
  'Incident response plan   /   v1.2',
);
entry(
  main,
  'Who can approve a return to normal use?',
  'Director',
  'Incident response plan   /   v1.2',
);
band(
  main,
  'To confirm: The plan calls for an annual restore test. No test result was supplied.',
  'amber',
);

main = screen(
  3,
  'Identify the work at risk',
  prepare,
  prepare,
  situation,
  'The operator first selects the confirmed version and starts the required workers. The facilitator checks the scenario and its business impact.',
);
tabs(main, steps, 'Business impact');
text(main, 'Business impact', 21, 'Semi Bold');
entry(main, 'What is at risk?', 'Attendance and authorised pick-up');
entry(main, 'What does it depend on?', 'ClassHub office server   /   Shared files');
entry(
  main,
  'What could be interrupted?',
  'Staff may be unable to check the current attendance and collection records.',
);
band(
  main,
  'To confirm: Restore test for ClassHub office server. An annual test is required; no test result is supplied.',
  'amber',
);
entry(main, 'Who can make decisions', 'Director   /   Centre Manager');
text(main, 'Approved exercise references', 15, 'Medium', palette.green);

main = screen(
  4,
  'Check who makes each decision',
  prepare,
  prepare,
  situation + '   /   Locked',
  'The facilitator reviews 5 main updates and 6 follow-up options before locking the package. Locking creates the run. It does not start it.',
);
tabs(main, steps, 'Briefing');
text(main, 'Briefing for participants', 20, 'Semi Bold');
band(main, 'Exercise only. Do not contact real people or change systems.', 'blue');
text(main, 'Role briefings', 18, 'Semi Bold');
entry(
  main,
  'Business leadership',
  'Centre Manager and Director   /   Decide when normal use can resume.',
);
entry(
  main,
  'Service operations',
  'Operations Executive   /   Check how staff can keep attendance and collection records.',
);
entry(
  main,
  'Internal IT',
  'IT Executive   /   Explain what has been checked and what is still unclear.',
);
text(main, 'Who decides, who advises and who shares updates?', 16, 'Semi Bold', palette.green);

main = screen(
  5,
  'Approve the audience before sending',
  'Exercises',
  'Exercises',
  situation + '   /   In progress   /   0 of 8 updates sent',
  'First confirm the briefing and start. Approving an update and sending it to the selected inboxes are separate decisions. Nothing is sent by a timer.',
);
text(main, 'Briefing and roles', 16, 'Medium', palette.green);
text(main, 'Update 1   /   Shared files will not open', 21, 'Semi Bold');
entry(main, 'Recipients', 'Business leadership   /   Service operations   /   Internal IT');
tabs(main, ['Business leadership', 'Service operations', 'Internal IT'], 'Business leadership');
band(main, 'What have we observed? What is still unclear?');
entry(
  main,
  'Attendance and authorised pick-up',
  'Staff cannot open the shared files. The cause is not yet clear.',
);
text(
  main,
  'Exercise only. Do not contact real people or change systems.',
  15,
  'Regular',
  palette.muted,
);
actions(main, ['Approve update']);

main = screen(
  6,
  'Put the decision beside the response',
  '',
  'Your exercise',
  'Business leadership   /   In progress   /   ' + situation,
  'The role sees only updates sent to its inbox. On a larger display the reading text and response area grow together. Information-only follow-ups have no response form.',
  true,
);
text(
  main,
  'Exercise only. Do not contact real people or change systems.',
  14,
  'Medium',
  palette.muted,
);
tabs(main, ['Briefing', '1', '2', 'Follow-up 2', '3', 'Follow-up 3', '4', '5'], '5');
const columns = stack(main, 'Decision and response', 992, 24, undefined, 'HORIZONTAL');
const reading = stack(columns, 'Released update', 584, 18, palette.white);
pad(reading, 18);
text(reading, 'Update 5    /    3 h 10 min after the first report', 14, 'Medium', palette.muted);
text(reading, 'Is it time to restart?', 22, 'Semi Bold');
band(
  reading,
  'Discuss\nWho can approve restarting the service, and what do they need to see first?',
);
text(
  reading,
  'The team has been asked whether Attendance and authorised pick-up can restart. No one has confirmed that it is safe to do so.',
);
text(reading, 'Chat message from Director', 15, 'Semi Bold');
text(
  reading,
  'The four-hour target is getting closer. What recovery evidence and record checks should I see before deciding whether ClassHub can return to normal use?',
);
text(reading, 'Original update', 15, 'Medium', palette.green);
const response = stack(columns, 'Team response', 384, 14, palette.white);
pad(response, 18);
text(response, 'Team response', 19, 'Semi Bold');
field(response, 'What will the team do, and who will do it?', '', 2);
field(response, 'Why did you choose this?', '', 2);
field(response, 'What else do you need to know? (optional)', '', 2);
actions(response, ['Submit team response']);

main = screen(
  7,
  'Review the current response first',
  'Exercises',
  'Exercises',
  situation + '   /   In progress   /   7 of 8 updates sent',
  'After closure the facilitator chooses one applicable follow-up, records why, then approves and sends it. In this example all three follow-ups are information only.',
);
text(main, 'Responses and outcomes', 20, 'Semi Bold');
band(main, 'Update 5    /    Is it time to restart?    /    Response received', 'amber');
const review = stack(main, 'Current response and review', 812, 24, undefined, 'HORIZONTAL');
const saved = stack(review, 'Saved team response', 440, 12);
text(saved, 'Agreed actions', 16, 'Semi Bold');
text(saved, proposal);
entry(
  saved,
  'Why the team chose this',
  'A running server is not enough to trust collection records.',
);
entry(
  saved,
  'What the team needed to know',
  'When can IT and Operations report their checks to the Director?',
);
text(saved, 'Follow-up conditions', 15, 'Medium', palette.green);
const decision = stack(review, 'Facilitator review', 348, 12);
text(decision, 'Facilitator review', 16, 'Semi Bold');
field(decision, 'Review decision', 'Reviewed');
field(decision, 'What did the team decide?', '', 2);
field(decision, 'What is still unresolved?', '', 2);
actions(decision, ['Save facilitator review']);

main = screen(
  8,
  'Capture the debrief',
  'Exercises',
  'Exercises',
  situation + '   /   Completed',
  'Facilitator only. Record the debrief, then save a new copy to include later notes in the record used for a report. Older copies do not change.',
);
tabs(main, ['Exercise', 'Exercise record'], 'Exercise record');
actions(main, ['Save a new copy'], -1);
tabs(main, recordTabs, 'Debrief');
text(main, 'New debrief entry', 18, 'Semi Bold');
field(main, 'What the facilitator observed', '', 2);
field(main, 'What the exercise could not test', '', 2);
entry(
  main,
  'Whose feedback are you summarising?',
  'Business leadership   /   Service operations   /   Internal IT',
);
actions(main, ['Record debrief']);

main = screen(
  9,
  'Separate proposals from open questions',
  'Exercises',
  'Exercise record',
  situation + '   /   Saved exercise record',
  'Facilitator only. Check the linked evidence, then accept, edit or reject the draft. A proposed action is not an assignment or proof that the work was done.',
);
tabs(main, recordTabs, 'After-action review');
text(main, 'After-action review    /    Unreviewed draft', 20, 'Semi Bold');
text(
  main,
  'This review covers the discussion, not actions taken or services restored.',
  14,
  'Regular',
  palette.muted,
);
const summary = stack(main, 'Cited excerpts', 812, 20, undefined, 'HORIZONTAL');
const team = stack(summary, 'Team response', 450, 8);
text(team, 'What the team proposed', 16, 'Semi Bold');
text(team, proposal, 15);
text(team, 'Update 5   /   Team response', 14, 'Medium', palette.green);
const open = stack(summary, 'Unresolved item', 342, 8);
text(open, 'For follow-up', 16, 'Semi Bold', palette.amber);
text(
  open,
  'Proposed paper attendance and a safe collection check. No one was assigned to check the printed list.',
  15,
);
text(open, 'Update 3   /   Facilitator review', 14, 'Medium', palette.green);
text(main, 'Supporting findings (9) and evidence', 15, 'Medium', palette.green);
text(main, 'Proposed improvement actions    /    4 of 4 unassigned', 17, 'Semi Bold');
entry(
  main,
  'Decide who will check that the printed list is current before staff rely on it, and record the check.',
  'Owner: Unassigned     Due: Not set     Status: Proposed',
  'Update 3   /   Facilitator review',
);
actions(main, ['Edit draft'], -1);

for (const item of screens) {
  const body = item.main.parent;
  if (!body || body.type !== 'FRAME') throw new Error('Missing workspace');
  body.minHeight = 740;
}
const footer = stack(root, 'How to read the example', 3216, 10, palette.white);
pad(footer, 24);
text(
  footer,
  '11 entries prepared     /     8 updates sent     /     5 team responses',
  23,
  'Semi Bold',
);
text(
  footer,
  'ClassHub illustrates practice towards Cyber Trust Promoter. The SME owns its self-assessment. No workbook answer, certification or live service recovery is inferred.',
  18,
);
text(
  footer,
  'The example uses a scripted rehearsal. Independent evaluation and Form B acceptance remain separate.',
  17,
  'Regular',
  palette.muted,
);

// Build beside the original. Publish only when the draft fits, then retain all old layers.
function inspect(frame, issues) {
  let end = 0;
  const vertical = frame.layoutMode === 'VERTICAL';
  for (const child of frame.children) {
    const start = vertical ? child.y : child.x;
    if (
      start < end - 1 ||
      child.x < -1 ||
      child.y < -1 ||
      child.x + child.width > frame.width + 1 ||
      child.y + child.height > frame.height + 1 ||
      (child.type === 'TEXT' && (child.textAutoResize !== 'HEIGHT' || child.height < 1))
    ) {
      issues.push({ id: child.id, name: child.name, parent: frame.id });
    }
    end = start + (vertical ? child.height : child.width);
    if (child.type === 'FRAME') inspect(child, issues);
  }
}
const issues = [];
inspect(root, issues);
if (issues.length)
  return { createdNodeIds: created, mutatedNodeIds: mutated, draftId: root.id, issues };
const replacement = [...root.children];
for (const item of [...current.children]) {
  root.appendChild(item);
  mutated.push(item.id);
}
for (const item of replacement) current.appendChild(item);
root.name = 'Archive - 10 November 2026 workflow';
page.name = pageName;
mutated.push(page.id, current.id);
inspect(current, issues);
return {
  createdNodeIds: created,
  mutatedNodeIds: mutated,
  pageId: page.id,
  rootId: current.id,
  archiveId: root.id,
  screens: screens.map(({ number, title, panelId, screenId, contentId }) => ({
    number,
    title,
    panelId,
    screenId,
    contentId,
  })),
  textCount: current.findAllWithCriteria({ types: ['TEXT'] }).length,
  frameCount: current.findAllWithCriteria({ types: ['FRAME'] }).length,
  size: { width: current.width, height: current.height },
  issues,
};
