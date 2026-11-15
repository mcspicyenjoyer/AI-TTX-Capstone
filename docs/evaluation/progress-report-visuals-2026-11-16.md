# Progress report visual supplement

Date: 16 November 2026. Documentation and read-only evidence capture only.

## Purpose and source boundary

The user requested a draft architecture diagram and Docker Desktop screenshots to supplement the capstone progress report. The new Word copy and reusable visual pack remain outside Git in the Capstone Project document folder. The original draft and the 15 November revised report are preserved.

The diagram was checked against PROJECT, WORK, architecture, the Form B alignment, relevant decisions, `compose.yaml`, `Dockerfile`, `src/server/app.ts` and `src/server/subscription-worker.ts`. The inspected checkout was `branching-engine` at documentation checkpoint `4d3fedd`; the application baseline remains `fbafe856`. It is an explanatory draft, not proof that this branch is deployed.

- Browser commands go through application-owned authentication, membership, schema, revision and recipient checks. Participant filtering is server-side.
- The application services are modules within one backend. A named volume provides persistence outside the source tree and separately from the application image.
- The optional subscription adapter is a trusted host process, not another application container. Its five worker modes do not imply five Docker services. Model output remains a validated proposal for human review; manual continuation is retained.
- Local follow-up selection and recommendation are partial progress. Generation, complete review/choice/acknowledgement UI and branch-aware record/AAR integration remain open. The CSA ChatGPT prototype is a separate approach and does not inherit the application's controls.

## Docker observations

After the user enabled app access, Computer Use captured two original Docker Desktop windows on 16 November at 07:48:19 and 07:48:49 Singapore time. List filters were set to `ttx`; window layout, visible columns and a Compose-row expansion were adjusted for readability. No screenshot pixels were edited or reconstructed.

1. Containers: the overview explicitly reported no running containers. The expanded base application stack displayed its configured port mapping. Read-only CLI inventory corroborated that all seven retained TTX containers were in an Exited state. These are retained historical environments, not a new deployment or evidence of the latest local branch running.
2. Volumes: seven named TTX volumes were visible, including retained full-demo, rehearsal and storyline data. The `In use` marker refers to a container association and is not evidence that the container is running. Volume presence does not verify data contents, backup integrity or restoration.

No container was started, stopped, rebuilt or deleted. No volume contents were opened or changed. No credentials, private exercise records or host-organisation source material were included in the screenshots. No exercise, live AI operation or software suite was run for this task.

## Deliverables and verification

- The new external report has 28 pages, six figures, thirteen tables and the same 29 references. Appendix D contains the architecture on page 26 and two landscape screenshot pages on pages 27-28. The main progress cutoff remains 15 November; captures carry their own dates.
- The reusable visual pack contains an editable draw.io file, its high-resolution PNG, both original screenshot PNGs, a short index and a SHA-256 provenance manifest. Private captures and Word reports are not staged in Git.
- Structured checks preserve all original report paragraphs and table text, require figure descriptions, verify figure/reference numbering and section orientation, and confirm that embedded screenshot bytes match the originals. Both earlier Word files retain their verified hashes.
- Microsoft Word exported the document; the canonical document renderer rasterised it using bundled Poppler. All three new pages and twelve changed original page rasters were visually inspected. The other original pages are pixel-identical to the previously inspected report. No blank or clipped page remained.
- Repository Markdown formatting and diff checks are recorded in the checkpoint handover. This does not establish independent human acceptance, assessment success, a working current deployment or completed Form B scope.

## Next work

Continue the existing reviewed-branching milestone in WORK. This visual supplement neither changes assessed scope nor authorises deployment, publication or additional live calls.
