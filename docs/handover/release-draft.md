# Windows releases

**For facilitators:** open [Releases](https://github.com/mcspicyenjoyer/AI-TTX-Capstone/releases), choose the agreed version and download **TTX-Platform-Windows.zip** under **Assets**. Do not choose **Source code**. Use **Extract All** and follow the [first exercise](../../README.md#first-exercise-on-windows). An update needs the complete ZIP and a [backup and upgrade check](operator-guide.md#updating-an-installation). Nothing on an existing laptop changes when a release appears.

## What starts a release

| Maintainer action | Result after checks pass |
| --- | --- |
| Push or merge into `main` | One **Pre-release** for the last commit in the push. Its tag is `preview-` followed by the first 12 characters of the commit ID. It does not replace the latest numbered release. |
| Push a version tag such as `v1.0.0` | A numbered release for that commit. The commit must already be on `main`. |
| Commit locally, push a different branch, open a pull request or delete a tag | No new release. |

The [workflow](../../.github/workflows/windows-release.yml) must be included in the pushed revision. Include the launcher, first-use guide, Node.js licence, both fictional PDFs, packaging scripts, application, tests and lockfile. Do not commit an existing ZIP. GitHub Actions must be enabled and repository rules must allow the workflow to create releases and preview tags with its built-in token. No personal token, ChatGPT sign-in or paid AI request is needed.

A Windows job installs the locked dependencies on Node.js 24.19.0 and performs the [build and checks](operator-guide.md#build-the-windows-package). It checks the extracted launcher and two exercises with fictional inputs. Only the tested ZIP goes to a separate job with permission to publish. That job verifies the Windows checksum and uses the [GitHub CLI](https://cli.github.com/manual/gh_release_create) to upload both files before publication. It checks that the tag points to the tested commit and compares the [digests GitHub reports](https://docs.github.com/en/rest/releases/assets) for both files with the expected values. A failure of this last check needs investigation: the release may already be visible.

## Mark a version for handover

Review the preview and complete the first four [handover checks](#handover-checks). Choose an unused version. In this example, replace `REVIEWED_COMMIT` with the full commit ID from the preview. Push only this tag. GitHub repeats the checks and builds the numbered release from that source, so its ZIP hash can differ from the preview.

```sh
git tag -a v1.0.0 REVIEWED_COMMIT -m "TTX Platform for Windows v1.0.0"
git push origin v1.0.0
```

Check [Actions](https://github.com/mcspicyenjoyer/AI-TTX-Capstone/actions/workflows/windows-release.yml) for the result. Follow the release link in the summary. Download the ZIP and **TTX-Platform-Windows.zip.sha256** from that same release. In PowerShell, in the download folder:

```powershell
$expected = (Get-Content .\TTX-Platform-Windows.zip.sha256 -Raw).Split(' ')[0]
(Get-FileHash .\TTX-Platform-Windows.zip -Algorithm SHA256).Hash -eq $expected
```

Expect `True`. Stop on a mismatch. A match checks file contents, not the publisher's identity. These builds are unsigned.

**If a job fails:** a failed build or test prevents publication. For a temporary interruption, retry the failed job in Actions. If the temporary ZIP has expired after three days, repeat all jobs. For a code change, push the correction and use a new version if needed. Never move a tag or overwrite a published ZIP. A retry checks the original files against the release notes without replacing them. Check an incomplete draft, changed tag, missing file or permission error before trying again.

## Local build record

**Local working copy, 31 December 2026. No tag or release has been created for this build.** The tested ZIP came from a working copy with uncommitted changes. Do not label it with the current Git commit. The download instructions at the end are for a private handover. GitHub uses the notes in the workflow, not these local build records.

**AI-assisted startup, not a release:** `build/TTX-Platform-Windows.zip`, 53,651,065 bytes. SHA-256: `91e34dba20d2d0d15d70233a6b0a9e9845bb87883c21bf7cd5cbf8b71b51804c`. See the [startup checks](../evaluation/guided-windows.md#ai-assisted-startup). Recalculate after rebuilding or signing.

**Previous direct IP build:** `build/TTX-Platform-Windows-d6455e9a.zip`, 53,648,723 bytes. SHA-256: `d6455e9ae29c751116da4c1d1cf230b90a3755b8f77db1f1e28601a9e01febe9`. The [direct HTTP checks](../evaluation/lan-rehearsal.md#direct-http) are separate from the live AI exercise.

**Previous HTTPS-only build:** `build/TTX-Platform-Windows-1b753a44.zip`, 53,645,074 bytes. SHA-256: `1b753a4466e3dd24ebc7144c211f582650b67a90aa23ef043262cff675609652`. See the [earlier checks](../evaluation/lan-rehearsal.md#software-checks).

## Choose the audience

The project repository was public when checked. A published GitHub pre-release there is public too. GitHub also links to the tagged source, which can reveal exercise outcomes. For an invitation-only pilot, use an approved private transfer to named recipients. Keep the repository, reports and answer keys away from people still making independent judgements. Do not change repository visibility to arrange a pilot.

A [GitHub release](https://docs.github.com/en/repositories/releasing-projects-on-github/about-releases) provides the Windows application alongside the tagged source for Docker users. It does not build a Docker image. The application does not need GitHub access to conduct an offline exercise.

**Terms to confirm:** the working copy has a Node.js licence and the ZIP includes third-party notices. There was no project licence at the repository root when checked. Ask the project owners to confirm the intended use and distribution terms for the application and example documents before sharing. The [GitHub licensing guide](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/licensing-a-repository) distinguishes a public repository from a licence to reuse the project.

## Handover checks

1. Check what may be shared **before pushing to `main`**. Confirm permission for the source, bundled fictional documents, third-party material and release notes. Keep participant records, local data, certificates, private keys, access files, AI sign-ins, test traces, private returns and answer keys out of the release.
2. Identify the exact reviewed commit. Check its Windows results in Actions. Separately [test Docker](../../README.md#verification) if it is part of the handover. Check the extracted contents and notices, intended browser, first access and the organisation's software policy.
3. For an update, verify a backup, the change from the previous version and a restore on a separate test account using [fictional records](operator-guide.md#updating-an-installation). State which versions were actually checked. If no upgrade has been proven, say so and limit the preview to fresh test installations.
4. Keep the complete `TTX-Platform-Windows.zip` as one asset. Use the checksum for that release. Never carry over a digest from a local build or an earlier release. Signing or rebuilding changes the file.
5. For a public handover, [push the reviewed version tag](#mark-a-version-for-handover) and verify the resulting release. Check that the ZIP can be downloaded and opened as a recipient would. Record the result, not just the upload. For an invitation-only handover, use the approved private channel instead.
6. Give recipients the link to the [specific release](https://docs.github.com/en/repositories/releasing-projects-on-github/linking-to-releases), not the source ZIP or a moving link to the latest build. For a correction, issue a new version with new checks rather than replacing an old file under the same name.

Record privately: audience and approver, commit and tag, ZIP size and SHA-256, build and test results, upgrade limits, policy decision, distribution date and recipient check. Do not store names or sign-in details in this file.

For a private pilot, give the approved contact responsibility for announcing replacements. For a public release, a maintainer with a GitHub account can choose **Watch > Custom > Releases** for [release notifications](https://docs.github.com/en/subscriptions-and-notifications/get-started/configuring-notifications). This keeps the update decision with the organisation and avoids an online check when the app starts.

## Example private handover notes

### TTX Platform for Windows | Technical preview

**For a team practising an incident discussion with fictional material.** The facilitator needs a trusted 64-bit Windows computer. This is an unsigned prototype. Use it only if your organisation permits it. Do not bypass a warning.

**Download:** use **TTX-Platform-Windows.zip** from the agreed private channel, not a source archive. This preview includes the application, a first-use guide and two fictional example documents. Docker is not needed for the Windows application.

**Start:** choose **Extract All**, read **Start here.txt** and open **TTX Platform.exe**. Keep the files together. Choose **Local network** for a meeting or **This computer only** for private practice. After setup, save the facilitator code privately and choose **Open exercise**.

**Separate laptops:** only the facilitator installs the app. Check the detected network adapter and choose **Start on network**. Use **Copy address** to share the link. Give each participant only their own one-time pass. The agreed reply is shared. Facilitator notes stay on the host. Direct HTTP needs no certificate but does not encrypt traffic. Use fictional material on a trusted private network only. For HTTPS, all laptops must trust the server certificate.

**What changed:** the facilitator can now confirm the organisation, choose the version to use, review the package, lead the discussion and check the report without transferring files to a technical operator. The facilitator still decides what to send and reviews the findings.

**AI assistance:** the Windows launcher selects AI assistance first. It checks the facilitator's Codex installation and ChatGPT sign-in. If asked, sign in with an approved account or choose **Continue without AI**. Participants do not need ChatGPT. Check the material and destination before sending each request. The prepared ClassHub example works without an AI account. Do not use real plans or personal details.

**Existing installations:** no automatic updates. This preview is for fresh test installations. Do not replace just the EXE or open an existing exercise database with an untested version.

**Release details to complete before approval:** version, date, approved installation requirements, changes since the last release, known limits, support contact, exact ZIP size and SHA-256.
