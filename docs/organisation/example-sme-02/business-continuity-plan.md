# Merlion Education Pte. Ltd.

## Tampines Centre | Business Continuity Plan

Working draft for management review, 9 December 2026

Owner: Centre Manager | Distribution: Director, Centre Manager, Operations Executive, IT Executive and Data Protection Officer

### 1. When normal records are unavailable

The Centre Manager directs continuity arrangements when an interruption prevents staff from relying on class lists, attendance, collection authorisations or booking records. Open an incident log. Record when the disruption was first noticed, which records can still be trusted, the next affected class or invoice run, the staff available and when the position will be reviewed. Do not wait for the cause to be established before arranging supervision for students.

The Centre Manager decides which activities can continue safely. Staff escalate to the Director if the Centre Manager cannot be reached; this is not a transfer of the Director's approval powers to front desk staff. The IT Executive works weekdays from 09:00 to 18:00. An email sent outside those hours is not an acknowledgement of support.

### 2. Service priorities

| Service | Minimum operating arrangement | Time or data constraint |
| --- | --- | --- |
| Attendance and authorised collection | Front desk and tutors account for each student. Staff verify collection authority separately before release. ClassHub runs on the Tampines office server. | Weekday classes start at 15:00. The ClassHub recovery target is four hours; the maximum acceptable loss of ClassHub records is one day. Neither target permits staff to use an unverified collection record. |
| Lessons and shared teaching files | The Operations Executive checks with tutors which lessons can run safely with the materials available. The Centre Manager decides which classes must change. | No separate recovery time or data-loss target is recorded for the shared folders. |
| Trial and make-up bookings | Operations checks BookSlot from an unaffected device. Hold new confirmations if the class list or capacity cannot be verified. | No recovery time or data-loss target is recorded for BookSlot. |
| Fees and invoices | Operations checks FeeLink for existing invoices and payment status before reissuing an invoice or asking for another payment. Record unresolved items. | Monthly invoices are issued on the first day of the month at 10:00. Inform the Director and FeeLink if that run is at risk. |

The centre website provides information and links to BookSlot and FeeLink; both portals are hosted separately. Check the affected service rather than inferring a portal outage from a website outage. Microsoft 365 is used for staff communications and working files. It is not the register of authorised collectors.

### 3. Attendance and collection on paper

1. Front desk staff obtain the latest available printed class list and check its date and class. Record arrivals, departures, changes, the time and the staff member making each entry. Tell the Centre Manager if a current list cannot be located.
2. Before releasing a student, check the collector against a reliable authorisation record. A name on the attendance sheet establishes attendance, not collection authority. If staff cannot verify the collector, keep the student with a staff member, use the parent's contact number already on record, and inform the Centre Manager. Do not use a number supplied at the counter as the basis for release.
3. Keep the paper register at the front desk under staff control. Do not photograph it or share it through personal messaging accounts. Hand it to the Operations Executive for reconciliation when ClassHub becomes available for checking.

### 4. Recovery and return to normal use

The office server's ClassHub data and shared folders are scheduled to copy to the on-site NAS at 23:00 each night. The copy does not cover the public website, BookSlot, FeeLink or Microsoft 365. A restore has not been tested. The IT Executive must establish the date and condition of the last usable copy and the availability of a suitable test system before estimating a return time.

The planning estimates are about two hours for ClassHub data alone or eight hours for the full server, once a safe copy and test system are available. Neither estimate includes checking the records or entering changes made on paper. If the available recovery point is older than one day, or the four-hour target is at risk, report the gap to the Centre Manager and continue the paper arrangements.

| Decision | Responsibility |
| --- | --- |
| Isolate affected equipment | The Centre Manager may direct isolation of an affected device or server. Only the Director may approve disconnecting the whole centre from the internet. |
| Test restored data | The Centre Manager authorises the restore test. The IT Executive records the copy used, the recovery point and the checks performed, away from the live system. Test approval is not authority to reopen. |
| Validate records | Operations and front desk staff check class lists, attendance and authorised collectors against trusted records and reconcile changes since the recovery point. Keep disputed entries on hold. |
| Return to normal use | The Centre Manager gives the Director the check results, outstanding differences and proposed scope. Only the Director may approve return to normal use. Record the decision and time; retain paper arrangements for any work not cleared. |

### 5. Communications and follow-up

The Centre Manager gives routine updates to affected families using the approved wording. The Director clears non-routine parent messages, media responses and public statements. Refer possible exposure of personal data to the Data Protection Officer for assessment. The Centre Manager handles the insurer's separate notification requirement under the incident response plan.

Keep the incident log, paper registers, reconciliation record, approvals and unresolved items together under controlled access. For a Medium or High incident, the Centre Manager convenes the incident response team within two weeks. Record each agreed change, its owner, due date and how completion will be checked.

Related records: Cyber Incident Response Plan v1.2, sections 3, 5-9; Tampines centre network drawing; Centre Manager's completed preparation sheet, service, backup and decision records.
