# weekly-reports — the history of the Signer's safety checks

Every Monday an automatic check reviews the KLV Signer and emails a report
(see ../WEEKLY-CHECK.md). The check itself never changes anything. When a
report is worked through in the claude.ai project "KLV Signer App", it is
saved here **as it arrived**, one file per Monday (`YYYY-MM-DD.md`), with a
short note at the end on what became of each point.

What is open right now is in ../OPEN-FINDINGS.md; these files are the
history behind it. Nothing in them is secret (no keys, no passwords).

| Date | Verdict | Outcome |
|---|---|---|
| [6 Oct 2026](2026-10-06.md) | Something needs a look (1 Medium, 7 Low) | All fixed 6 Oct (0.1.1) |
| [12 Oct 2026](2026-10-12.md) | Something needs a look (1 Medium, 9 Low) | All fixed 19 Oct |
| [19 Oct 2026](2026-10-19.md) | All fine (2 Low, docs) | Both fixed 19 Oct; missed the open 12 Oct Medium (see file) |
| [26 Oct 2026](2026-10-26.md) | Something needs a look (6 Low; tests couldn't run in its sandbox) | 3 fixed 26 Oct, 2 accepted, 1 open (not security) |
| [2 Nov 2026](2026-11-02.md) | Something needs a look (1 Low; new build-tool warnings; tests couldn't run in its sandbox) | Warnings accepted, Low fixed in 0.1.6; tests run on the Mac (150 pass); GitHub now runs the tests |
| [9 Nov 2026](2026-11-09.md) | Something needs a look (2 Low docs; 2 look-alike variants collected) | Both docs fixed 9 Nov (5a7d5a6); variants for the monthly round |
| [16 Nov 2026](2026-11-16.md) | All fine | SECURITY.md date fixed (0b04784) |
| [23 Nov 2026](2026-11-23.md) | All fine (2 new variants collected) | Both fixed before 0.1.7 release (33e4303) |
| [30 Nov 2026](2026-11-30.md) | Something needs a look (4 Low docs; 1 look-alike variant collected) | Doc fixes 30 Nov (58b8d75); the collected variant was missed then, fixed 8 Dec |
| [7 Dec 2026](2026-12-07.md) | Something needs a look (3 new build-tool warnings, 5 monthly-round look-alikes, 1 open Low) | Warnings documented, look-alikes fixed in 0.1.7 (8 Dec), Low still open |
| [8 Dec 2026](2026-12-08.md) (3 extra) | All fine; then twice Something needs a look (Low docs + Low collected) | Runs 1–2 fixed at once in 0.1.7; run 3: doc wording fixed, 2 points collected for 4 Jan 2027 |
| [14 Dec 2026](2026-12-14.md) | All fine (7 Low docs; 4 look-alike variants collected) | Docs fixed 14 Dec, example app on connect-crypto 0.2.1; variants for 4 Jan 2027 (now 7); release checksum checked by hand |
