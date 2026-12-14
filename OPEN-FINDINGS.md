# OPEN-FINDINGS.md — what reviews found and isn't fixed yet

The weekly check (WEEKLY-CHECK.md) reads this file every Monday and lists
every point that is still open in its report, so nothing drops out of view
just because the code didn't change that week. The reports themselves are
kept in weekly-reports/. When a point is fixed, move
it to "Fixed" with the date; when it's accepted as it is, move it to
"Accepted" with the reason.

## Open

- Low (weekly check 26 Oct 2026; wording corrected 8 Dec after the check of
  7 Dec) — The password checker's table of shifted symbols mixes English
  and German/Swiss key positions and uses it for every keyboard. Effect: a
  slightly wrong "neighbouring keys" score for some passwords; not a
  security gap.

## Collected for the monthly round (misleading-text variants)

Since 2 Nov 2026 (Raphael): new ways to make a signed TEXT look like
something else (another look-alike alphabet, odd characters, wording
tricks) are Low by nature in this setup: a request only comes when the
owner starts it, from an app he allowed, and a text can never move
anything. So they no longer turn a weekly report into "Something needs a
look". They're collected here and fixed together once a month (first
Monday of the month). Not collected but handled at once, as before:
anything that could make a text pass as a transaction, hide or reorder
part of what's signed, or concerns transactions, keys or the Android side.

- Low (third extra check, 8 Dec 2026) — Old number signs like Old Italic
  `𐌠` (looks like "I"), `𐌢` (like "X") and Aegean `𐄇` (like "l") get no
  yellow warning and are labelled "number sign"; they do show as codes in
  "Show exact characters". Also about 75 other unwarned signs (㋀ ㏠ ℉ ⅟ ↉ …).
- Low (third extra check, 8 Dec 2026) — 47 characters such as `µ`, `ℏ`, `ℵ`,
  `𝚤` get the warning "styled or unusual Latin" but the label "letter of
  another alphabet": both sound cautious, they just don't match.

- Low (weekly check 14 Dec 2026) — Symbols that look like letters get no
  warning, only the label "symbol": `∣` `│` look like "l" ("Wa∣∣et"), and
  `∪` `∨` `℮` look like U, v and e.
- Low (weekly check 14 Dec 2026) — A plain letter plus a dot below or cedilla
  mark (e + U+0323 shows as "ẹ") gets no warning (already so before 8 Dec).
- Low (weekly check 14 Dec 2026) — Apostrophe-like modifier letters
  (`ʼ` `ʹ` `ʻ` `ˈ` `ː`) are warned as "another alphabet", although they look
  like punctuation.
- Low (weekly check 14 Dec 2026) — Look-alike digits (`❶` `²` `⓵`) get a
  warning about "styled or unusual Latin" letters: the wrong wording for a
  digit (the "Show exact characters" label is right).

- Low (phone test F38, 8 Dec 2026, Raphael) — In "Show exact characters" the
  shading behind codes and the ⟨ ⟩ brackets are a bit hard to notice on the
  phone (underline and colour are clear). Possible: a stronger shade or a
  border.

Decided 8 Dec 2026 (Raphael): after three extra checks in one day, further
look-alike corners of Unicode are collected for the next monthly round
(Monday 4 Jan 2027) instead of being chased at once; "Show exact characters"
is the safety net for them.

## Accepted

- 26 Oct 2026 — The example app's "pass a request on" test screen ships in
  every example build (Low, weekly check 26 Oct): it can't be opened from
  outside and only asks for the address; it's how a tester sees on a phone
  that the Signer refuses passed-on requests (TESTING.md F30). Its comments
  say so, so developers copying the example can leave it out.
- 26 Oct 2026 — A signed text isn't tied to the app that asked for it (Low,
  weekly check 26 Oct): that's Klever's message format. SECURITY.md
  ("Misleading text to sign", Partly) and SIGNER-PROTOCOL.md 3c tell
  services to put their name and a one-time number in the text.

## Fixed
- 8 Dec 2026 — Second extra check of 8 Dec (3 Low docs, 3 Low collected; fixed
  at once in 0.1.7): one rule (`latinKind`) now decides both the warning and
  the label for every Latin letter: accented A–Z and a short list of
  ordinary letters (ß ẞ æ ø œ ð þ ł đ ħ ŋ ı ŧ) are calm and unwarned,
  every other Latin letter is warned and labelled "unusual" (Ɩ ƅ Ƽ ȷ ĸ were
  unwarned with a calm label, ŀ ǆ warned with a calm label). Unicode short
  forms with commas, dots, colons or slashes count as look-alikes (🄁–🄊
  "0,"–"9,", ㏂ "a.m.", ㏘ "p.m.", ℅ "c/o", 🄪 "〔S〕"), and 🄍 as "0". A test
  now checks over all of Unicode up to U+1FFFF that no character has a calm
  label with a warning or a worrying label without one. My sweep after the
  fix only looked at characters named circled/squared/dingbat/Latin etc.;
  among those, only unit signs like ℃ ㎍ ㏀ and the fractions ½ ¼ stayed
  unwarned. (Corrected after the third extra check of 8 Dec: about 75 more
  characters outside that sweep are unwarned too, e.g. East Asian date and
  hour signs ㋀ ㏠, ℉, ⅟, ↉, and the old number signs collected below.)
  SECURITY.md footer date and two wording points corrected.
- 8 Dec 2026 — Extra check of 8 Dec (3 Low, collected; fixed at once in 0.1.7):
  (1) ⓿, ⓫–⓴, 🄋, 🄌 got no warning – every Unicode character named a
  circled/squared/negative/dingbat digit, number or letter was then checked
  against looksLike, and the 34 still missing were added (also ⓵–⓾, ㉈–㉏,
  🆊, 🆥, and ⱻ via Latin Extended-C); (2) a test now checks the ™ ª º
  warning; (3) ß, ø, æ … are labelled "Latin letter beyond A–Z" instead of
  the worrying "unusual Latin letter" (corrected after the second extra check:
  at first 15 warned letters like ŀ ǆ got the calm label – see the entry above). Test "look-alikes, completed (extra check 8 Dec 2026)".
- 8 Dec 2026 — Monthly round of 7 Dec (Signer 0.1.7): look-alikes now get the
  yellow warning and a "looks like" label, from one shared helper
  (`looksLike` in signMessage.js) so warning and label can't drift apart:
  `ǀ` `ꜱ` (9 Nov: click letters and Latin Extended-D/E/F/G now count as
  "styled or unusual Latin" and are labelled "unusual Latin letter", not
  "looks like" – corrected wording, second extra check 8 Dec); circled and squared letters `Ⓓ` `🄳` (9 Nov);
  `🅳` `🅓` and flag letters `🇩` (7 Dec: were labelled "symbol");
  `⒈` `⑴` `❶` `➀` `➊` (7 Dec: were "number sign"; now 'looks like "1."' etc.);
  superscripts and other look-alike digits `¹` `²` `፩` (7 Dec: no warning).
  Also new: `™`, `ª`, `º` and similar Unicode short forms now get the
  yellow warning too (their plain form is letters). ½, €, ß, ø, æ, é stay
  plain. Test "look-alikes (weekly check 7 Dec 2026)".
- 8 Dec 2026 — Collected by the weekly check of 30 Nov but not written down
  here at the time (found again on 8 Dec): an app could type a fake code with
  keyboard brackets ("D<U+0435>vikins"); in monospace `<` looks like `⟨`, and
  real codes differed only by colour and bold (hard for colour-blind users).
  Real codes are now also underlined on a shaded background, and the screen
  says so. Test in screens.test.js.
- 23 Nov 2026 — Two collected variants of the new "Show exact characters"
  view (weekly check 23 Nov; fixed before releasing 0.1.7, Raphael): real
  codes now use the brackets ⟨ ⟩, which aren't keyboard characters – an
  app writing "⟨U+0435⟩" gets its brackets shown as codes too, so a fake
  can't look like a real code (plain "[U+0435]" stays visibly uncoloured
  text). Labels: styled or letter-like characters say what they look like
  ('looks like "D"' for Ⓓ); Latin letters that aren't A–Z with accents are
  named "unusual Latin letter (some look exactly like plain ones…)" (ǀ, ꜱ).
  The other two collected points (no WARNING for ǀ ꜱ Ⓓ) stay for 7 Dec.
- 21 Nov 2026 — Outside feedback by jenniferseward (Signer 0.1.7):
  (1) "a text mixing Latin/Cyrillic plus zero-width characters must be
  caught before any signature, not only on the final screen" – checked:
  it's refused when the request arrives, before the approval screen opens,
  and the signing step refuses it again; a test now covers exactly this
  case. (2) Suggested a view of the exact code points: added as "Show exact
  characters" on the text-signing screen (each non-plain character as
  U+XXXX, highlighted, with its alphabet and UTF-8 bytes). It also makes the
  two collected look-alike cases above (ǀ, ꜱ, Ⓓ) visible as codes; their
  warnings stay for the monthly round.
- 2 Nov 2026 — Look-alike letters (Low, weekly check 2 Nov; Signer 0.1.6):
  a word mixing Latin with Armenian, Cherokee, Coptic, Lisu, Canadian
  syllabics, Georgian or Tifinagh is now refused too (before: only Cyrillic
  and Greek). A word
  written entirely in look-alikes ("СОРЕ" for "COPE") can't be refused
  (real Russian words look like that), so the approval screen now warns
  whenever a text has letters that aren't plain Latin, naming the
  alphabets, or styled or unusual Latin characters (fullwidth,
  mathematical, Roman-numeral, Kelvin sign, phonetic letters; found by the
  four-reviewer check the same evening, with the Georgian/Tifinagh gap, a
  wrong label for mathematical Greek, two GitHub-workflow hardening points
  and small doc gaps, all fixed 2 Nov). Risk was low either way: a text can't move anything, and a
  look-alike text doesn't pass as the real one at a service.

- 26 Oct 2026 — Second opinion (ChatGPT, on the 0.1.3 text-signing code):
  no transaction-signature bypass, no approval bypass found. Acted on:
  words mixing Latin with Cyrillic/Greek look-alike letters are refused
  (could fake a name); Klever's message format is now also rebuilt by hand
  in a test, which showed the prefix starts with an invisible byte (0x17)
  that SIGNER-PROTOCOL.md didn't mention (corrected; the Signer itself was
  right, it uses Klever's library). Not a problem: its "confirmed defect"
  (normal spaces refused) was a misreading of the rule; a test shows normal
  spaces pass. Already covered or accepted: the approval screen scrolls and
  Approve sits below the whole text; right-to-left text only alone (as for
  app names); signed texts not tied to the asking app (see Accepted); the
  biometric button, request routing and key wiping are the reviewed code
  shared with transactions.
- 26 Oct 2026 — Second opinion (Gemini, same code): no transaction
  misuse, no approval bypass, key handling fine. Not followed: "normalise
  the text (NFC) before signing" (the signature must cover exactly the text
  the app sent, or the service can't check it; both forms look and mean the
  same); "no scrolling" (every screen scrolls, Approve is below the text).
  Accepted (Low): the Android entry point doesn't refuse an empty text
  itself; the JavaScript check refuses it before anything is shown. Gemini
  also left out the prefix's invisible first byte, like the protocol did.

- 26 Oct 2026 — Back button on the text-signing screen answered "you left"
  instead of "rejected" (Low, weekly check 26 Oct): fixed; a test checks
  every request screen has a Back answer.
- 26 Oct 2026 — Hard-to-read texts passed the text check (Low): strike-through
  or piled-up marks, unusual spaces and more than two empty lines in a row
  are refused now.
- 26 Oct 2026 — Docs (Low): SECURITY.md date and history order;
  SIGNER-PROTOCOL.md intro and sample code mention SIGN_MESSAGE, 3c says how
  to get the public key from the address; `zod` added to the accepted
  build-tool warnings (DEPENDENCIES.md, WEEKLY-CHECK.md).

- 19 Oct 2026 — README.md said `@klever/connect-encoding` is used for small
  helpers; it isn't used by the Signer at all (Low, weekly check 19 Oct).
- 19 Oct 2026 — DEPENDENCIES.md "two issues" / "three advisories" (Low,
  weekly check 19 Oct): already corrected to four the same day.
- 19 Oct 2026 — Refusal of passed-on requests not proven on a phone (Low,
  weekly check 12 Oct): TESTING.md F30 passed (the example app's test link
  is refused with INVALID_REQUEST; the Signer doesn't even come to the front).
- 19 Oct 2026 — Release check could miss an open part written in an unusual
  way (Low, weekly check 12 Oct): only a plain "false" counts as closed now.

- 19 Oct 2026 — Accessibility check didn't fail safe (Medium, weekly check
  12 Oct): an unreadable list now means fingerprint/face only.
- 19 Oct 2026 — Android 12/13 could trip over the "is it a tool?" detail
  (Low): only read on Android 14+.
- 19 Oct 2026 — Damaged signing history replaced after one request (Low):
  the extra confirmation now stays for one hour.
- 19 Oct 2026 — Keyboard-pattern passwords accepted (Low): refused now
  (e.g. `123456789abc`, `1234qwerasdf`, `!QAZ2wsx#EDC`).
- 19 Oct 2026 — "Wrong password" shown when a new lock failed its test-open
  (Low): now says the password was right and nothing changed.
- 19 Oct 2026 — No tests for the test-open's failure cases (Low): added.
- 19 Oct 2026 — Example app weaker than its comments (Low): comments say
  what it checks and what it leaves to the Signer; version name 0.1.2.
- 19 Oct 2026 — Outdated docs (Low): RELEASING.md examples, DEPENDENCIES.md
  summary, SECURITY.md date, signingRules.js comment.

