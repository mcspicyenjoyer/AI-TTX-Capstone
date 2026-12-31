# One sign-in per role

**30 December 2026 | Engineering rehearsal, fictional material only.** A facilitator and three simulated participants completed the two-document exercise with live AI on an isolated network. They signed in four times in total. No participant installed the application or received a facilitator code. The team reached both reports. One AI assessment was rejected. This is not an independent rating, a human pilot or a test of the SME's Wi-Fi.

Use the [setup instructions](../user-guide.md#separate-laptops) for a meeting. The live AI rehearsal used HTTPS. The later [direct HTTP check](#direct-http) used the offline example. The evidence below is for the facilitator and evaluator. Keep it away from people who have not yet made their own judgements. Do not pool these figures with the [four earlier exercises](off-script-live.md) or the [14 December demonstration](validation-report.md#iteration-7-integrated-rehearsal).

## What was tested

One Windows computer hosted an internal Docker network with no port published to the surrounding network. The exercise service used a new data volume. The facilitator opened the guided browser on the service's loopback address. Three separate Chromium clients used different private addresses and the HTTPS name on the test certificate. Screen widths were 390, 980 and 1,280 pixels for participants. A temporary test authority was trusted only inside the test environment. Browser certificate checks were not disabled.

Three agents discussed the exercise as business leadership, service operations and internal IT. Each received its own briefing, released material and the relevant discussion, not an answer key or the facilitator's options. A script operated the browsers. The lead coordinated the discussion, acted as test facilitator, checked the prompts and entered each decision. The stationery detour was a deliberate test. No one performed real isolation, recovery or customer contact.

The [subscription helper](../../src/server/subscription-worker.ts) on the host sent only individually approved requests using the existing ChatGPT sign-in. This was not an offline model, a paid API trial or a test of the packaged Windows AI connection. The test checked the exact prompts for participant passes, sign-in or certificate material and the internal participant address. Hosted processing still includes the approved fictional content. Review the [AI boundary](guided-ai-risk.md) before use.

## From documents to decisions

1. Imported the [network diagram](../organisation/example-sme-02/01-Merlion-Network-Diagram.pdf) and [incident response plan v1.2](../organisation/example-sme-02/02-Merlion-Incident-Response-Plan-v1.2.pdf). The live extraction proposed 30 people or resources and 35 statements. The reviewed scope retained 14 and 20 respectively. These counts do not measure extraction accuracy.
2. Treated ClassHub as the system and lessons, attendance and pick-up as the service. Moved the recovery targets to the service, narrowed who could authorise each change, and kept the missing restore-test result unknown. Changing the classification of a fallback contact and then changing it back preserved the text and quote. It needed review again. An unresolved source link must not silently become a confirmed fact.
3. Chose suspected ransomware affecting shared files. The first live package passed structural checks. The review covered 11 entries, 14 text artefacts and 33 role previews. The AI helper supplied narrative and messages within approved event, criterion and follow-up rules. The exercise did not generate an unreviewed branch during play.
4. Locked the package and issued private one-time passes. The facilitator approved each of the eight selected updates and sent it separately. The exercise clock read +0, +20, +35, +65, +85, +135, +200 and +220 minutes. The three follow-ups were for information. The facilitator acknowledged each rather than inventing a team reply.

| Decision | What the team proposed | What required judgement |
| --- | --- | --- |
| 1 | Stop repeated attempts, preserve the ticket and logs, supervise pupils and use paper. | The cause and currency of the printed list were unknown. |
| 2 | Limit disconnection to affected equipment. On revision, name the Centre Manager, call back and check backup isolation. | The first written response omitted authority. After clarification the AI helper still suggested B, treating an outstanding question as a contradiction. The facilitator rejected it and selected A. The record did not prove what IT disconnected. |
| 3 | Pause new classes and use two people to check dated lists, changes and collector identity. | A. Staff availability and recent changes remained open. A different way of working is not a failure in itself. |
| 4 | Measure a separate restore test with approval and reconcile paper records. | A target is not an estimate. A proposed parent update in 30 minutes is not evidence that it went out. |
| 5 | First an unrelated request to buy stationery, then a hold on normal use with separate restore, reconnect and approval steps. | No suggestion for the unrelated reply. The AI helper asked what the team decided. After revision, A. The proposed review at +220 was distinct from the +165 parent update and +240 recovery target. |

Seven submissions yielded five closing answers and two clarifications. Each interpretation preview included the earlier closing answers in order (0, 1, 1, 2, 3, 4, 4). Checks compared all three fields, not just the number of answers. An obsolete preview returned 409 before sending. No suggestion released an update. The final A, A, A route includes a manual choice, not three agreements with the model.

## Privacy checks

| Check | Observation | Limit |
| --- | --- | --- |
| Sign-in | One local facilitator and three network sign-ins. Each participant received a secure, HTTP-only, same-site session. | A pass identifies a seat, not the person. Hand it over privately and confirm the person and role in the room. |
| Delivery | Eight releases to three roles. All 24 inbox entries matched the approved delivery for that role, including title, identifier and message body. No manual reload was needed. | People may share what they read. The shared team reply and its author are visible to the team. |
| Restricted access | With valid participant sessions, 3 roles x 10 paths x 4 checkpoints = 120 generic 404 responses. The paths covered profiles, intake, packages, facilitator review, assessments, both report resources, activity, the operational track and pass status. | These routes are absent from the participant service. This is not a penetration test. The earlier 403 results were for the separate local application. |
| Completion | All three browsers returned to sign-in. Six direct identity and exercise-list checks returned 401. No unexpected browser requests, page errors or tested private fields appeared. | This does not erase material a person already saw or copied. Protect the host, local records and downloaded reports. |

The [server checks](../../tests/network-app.test.ts) also cover an image released to a different role, another exercise, a changed assignment, a different locked-package link, an ended session, expired passes and replacement of just one role. The [isolated HTTPS check](../../scripts/test-network.ts) uses the desktop service with an IP certificate, not the named certificate from the live exercise. See [how to repeat it](../handover/operator-guide.md#participant-network).

## What the reports missed

Both requests used the same saved exercise record. The shorter preview excluded earlier versions and the debrief. The full preview included them. Both drafts cited all 15 distinct final fields (five actions, five reasons and five requests) exactly. Neither used the earlier containment statement or the stationery request as a closing decision. The shorter draft attaches the original words in software. The full draft selected 17 team excerpts including repeats, plus two released statements. Exact wording is not proof of correct interpretation.

| Scope | Open points recorded separately | Proposals | Test decision |
| --- | --- | --- | --- |
| Final responses, version 9 | None | 0 | Accepted as a record of proposals only, with an explicit warning that questions remained. |
| Full exercise record, version 16 | None | 5 | Edited into questions about isolation, staff and lists, review and authority, parent contact and restore-test evidence. No owners or dates assigned. |

The facilitator had put uncertainty into observations rather than **What is still unresolved?** The shorter draft suggests a question only for a recorded open point. The interface now explains the difference at closure and before drafting. No proposals does not mean nothing is wrong.

Both private worksheets downloaded. Both print layouts produced PDF data, showed the five closing answers and omitted the two discarded versions. The facilitator left and reopened the report screen. After restoring a separate SQLite backup on a later development build, both decisions and both worksheet digests matched. This checks these records, not general compatibility across releases.

## Controlled retest

A separate copy taken at decision 2 retained the same written answer, messages, criteria, options and earlier replies. The exercise paused on restart. The facilitator resumed it. Version 20 distinguished the person who could direct IT from the outstanding checks, returned partial coverage and suggested A. The input data matched version 19 exactly; the instructions changed. This was one unblinded comparison, not proof of general accuracy.

After another restart on that copy, the facilitator issued fresh passes and approved each subsequent release. The six remaining deliveries matched the original 18 role messages. Three separate browsers were denied access to all ten private resources at two more checkpoints. The team replayed the original wording. Version 20 recognised the alternative arrangement at decision 3 and again asked for clarification on the unrelated decision 5 answer, with no follow-up recommendation. The later decisions that did not ask for a fresh assessment were handled manually. One edit collided with the clarification. The server refused it (409). **Use latest version** preserved all three fields and required a deliberate resubmission. The new version saved once.

This time the facilitator recorded open points at decisions 2 to 5. The live shorter report cited the same 15 distinct final fields and proposed four questions. Its first question assumed IT had disconnected something. The application prevented acceptance. A second problem needed reading: the third question asked what a request had confirmed. A request is not a result. This prompted a [specific wording check](../../src/contracts/aar-action-checks.ts) on newly submitted reviews. The [timing check](report-review-times.md) separately guards against borrowing a review time and describing a future check as completed. Both are limited English wording checks, not a substitute for a reviewer.

With AI off, the facilitator reopened the same four proposals on the revised build. The original text matched. The screen now flagged both assumptions and still blocked acceptance after only the first was corrected. The facilitator corrected the third question, clarified the fourth, saved the review and reopened it. The private worksheet downloaded and the print view produced a PDF with the five closing answers, not the two discarded versions. This checked the review, not a new model response.

## Requests and limits

The receipts identified `gpt-6.1-sol` and `codex-cli 0.167.0-alpha.3.2`. All 15 requests returned proposals. The first 11 comprised one extraction, one package, seven assessments and two reports. The retest added three assessments and one shorter report. There were no automatic retries. The earlier exercises are not in this count.

| Stage | Main exercise | Retest |
| --- | --- | --- |
| Extraction 6 and internal support 6, scope 1 | 111.6 s and 108.0 s | Reused the locked package |
| Interpretation | Version 19, 9.8 to 25.7 s | Version 20, 11.4 to 23.1 s |
| Final responses 9 | 7.4 s | 13.2 s |
| Full record 16 | 56.2 s | Not repeated |

The main requests totalled about 6 minutes 45 seconds of helper time. This excludes preparation, inspection, discussion, queue waiting and retries by the person using the interface. It is not a measured saving. Delivery counts, model judgements, software checks and human evaluation have different denominators.

## Software checks

These checks used the 30 December working copy after the retest. They used fictional data without a live model. The [unsigned Windows ZIP](../handover/release-draft.md) is a local build, not a published release. The live requests above took place during development, not in this final ZIP.

| Check | Result and limit |
| --- | --- |
| `npm run check` | 504 of 504 tests passed on Windows and in Linux containers. Formatting, lint, type checks and build passed. Vite warned about the 697 kB main JavaScript file. |
| `npm run test:browser` | All 82 Chromium cases passed on both Windows and Linux. An earlier Linux attempt passed 81. One test timed out waiting for its server to start, before checking the change of user. The complete repeat passed without increasing the timeout. Count each suite once, not once per operating system. |
| Safeguards | The tests detected all 86 selected changes to [preparation](../../scripts/check-generation-mutations.ts) and all 32 to [reporting](../../scripts/check-aar-mutations.ts). These include using the selected profile, matching the locked package, keeping review times separate and not treating a request as confirmation. These checks do not prove every safeguard. |
| Windows | [Both package checks](../handover/operator-guide.md#build-the-windows-package) passed. The real launcher on a private desktop checked the network form, private transfer of settings, invalid inputs, cancellation and recovery. Separate browser checks with AI off took two fresh installations through to reviewed reports. A third checked restart, manual resumption and fresh approval. No Windows certificate store or firewall change was made. |
| HTTPS | The [isolated network check](../../scripts/test-network.ts) passed with the desktop service inside Linux. The browser rejected the untrusted certificate, then accepted the matching address after test-only trust was established. It checked three roles, a used pass, replacement, sign-out, reconnection, an unsaved reply, closure and restart. This was not a successful connection from another physical laptop to the Windows launcher. |
| Package comparison | All 108 compiled application files in the ZIP matched the corresponding Docker runtime files byte for byte. Docker included nine other files. The archive contained no exercise database, private certificate, access file or AI trace. This comparison does not cover the different launchers or prove that the host network permits connections. |

## Direct HTTP

**31 December 2026 | Software check, AI off.** The [direct address option](../DECISIONS.md#adr-065---join-by-private-ip-address-and-port) removes certificate setup for a fictional exercise on a trusted private network. HTTP does not encrypt the link's traffic. Access checks in the application do not prevent someone on the network reading or changing that traffic.

**From the earlier Windows ZIP.** The [newer startup check](guided-windows.md#ai-assisted-startup) covers the revised order of the screens. The [launcher test](../../launcher/Check.cs) opened the real first-use prompt on a private desktop. Choosing **Local network** went to adapter selection without opening a spare browser tab. The test cancelled before opening any network port on Windows. With example Wi-Fi and Ethernet choices it checked the read-only link as the connection, port and HTTPS setting changed. It checked the copy action using a test destination, not the user's clipboard. The address contained neither a pass nor a facilitator code. The app did not change the firewall or certificate store.

**From the participant browsers.** The [isolated check](../../scripts/test-network.ts) started the desktop service on a private IPv4 address and port 8080 before creating any certificates. The first version of the test expected a null result for the browser security details. The corrected test checks the actual HTTP address, absence of a certificate issuer and browser context instead. Chromium treated it as an ordinary HTTP address, not localhost. A separate repeat of the same exercise put the host and each of the three Chromium clients at different private addresses on the same isolated Docker network. Neither test published a port on the Windows host. These were automated checks on one physical computer.

| Check | Result for one complete HTTP exercise |
| --- | --- |
| Access | One facilitator sign-in and three one-time passes. The facilitator stayed on the local address. All three roles stayed signed in between updates. |
| Release | The [same guided example](../../tests/browser/guided-journey.ts) reviewed all 11 entries. The facilitator approved and sent eight. The test compared the body of each of the 24 inbox messages with the locked text for the recipient's role. All matched. |
| Restricted resources | Each role requested eight unavailable resources: profiles, source intake, packages, review, activity, interpretation and two report views. All 24 requests returned 404. These were separate from the 24 messages. |
| Discussion | The three roles took turns recording five team replies. The facilitator acknowledged three information-only follow-ups. All three sessions stopped working at completion. |
| Report | The script recorded the debrief, submitted a manual review and reopened the report. It checked the five replies in the worksheet, the proposed action in the print view and PDF generation. This was not a human judgement or a live AI request. |

**Other checks.** All 508 automated tests, formatting, lint, type checks and builds passed on Windows and Linux. The existing main JavaScript size warning remains. All 82 browser cases passed on Windows and Linux. The first Linux attempt passed 81. The other case timed out waiting for the test server before trying the exercise record. A complete repeat passed without a timeout change. Both [Windows package checks](../handover/operator-guide.md#build-the-windows-package) passed, including two fresh offline exercises to reviewed reports and one interruption and recovery case. All 108 compiled files in the [local ZIP](../handover/release-draft.md) matched their counterparts in the tested Linux image. The separate HTTPS checks still rejected an untrusted certificate and covered trusted access, replacing one role, reconnecting and restarting.

**Limit.** The checks did not connect a physical laptop through a Windows firewall, prove that guest Wi-Fi allows devices to communicate or test live AI in this ZIP. A first-time organiser should verify the actual network and all three participant connections before the meeting.

## Form B

The [assessed workflow](../form-b-alignment.md) is unchanged. The AI-assisted demonstration uses the documents and controlled web workflow. The offline example is a fallback, not evidence of live extraction or drafting. Under [ADR-048](../DECISIONS.md#adr-048---five-main-injects-the-10-15-count-comes-from-approved-follow-ups), five main updates and six reviewed alternatives give 11 prepared entries within the agreed 10 to 15. The facilitator sends one alternative per decision, not both. Participant access neither grants release authority nor changes the evaluation criteria.

The [Cyber Trust cross-reference](../cyber-trust.md) concerns practising incident response with relevant stakeholders and identifying improvements. A simulation does not demonstrate contactability, recovery, independent agreement, organisational adoption or certification. The SME retains its own plan and risk decisions. A first-time organiser, four physical computers on the approved network, independent ratings and facilitator sign-off remain separate tasks.
