/*
 * message.test.js — signing a text (SIGN_MESSAGE, added 25 Oct 2026)
 * Run with `npm test` from the `app` folder.
 *
 * Checks that:
 *   - the Signer signs exactly like the Klever extension (Klever's message
 *     format), so e.g. the Devikins Legacy Hub's chat accepts it;
 *   - a text that could hide or rearrange what you read is refused;
 *   - a message signature can't pass as a transaction signature;
 *   - requests and answers have the right shape, and the Kotlin side knows
 *     the new request type.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  generateKeyPairSync, PublicKeyImpl, prepareKlvMessage, signMessageSync, verifySignatureSync, verifyWalletSignedMessage,
} from '@klever/connect-crypto';
import { blake2b } from '@noble/hashes/blake2.js';
import { keccak_256 } from '@noble/hashes/sha3.js';
import {
  characterView, checkMessageText, looksLike, otherLetters, signWalletMessage, MESSAGE_MAX_CHARS, MESSAGE_MAX_LINES, CODE_OPEN, CODE_CLOSE,
} from '../src/klever/signMessage.js';
import { ACTIONS, ERRORS, checkRequest, messageSignedReply, PROTOCOL_VERSION } from '../src/requests/protocol.js';

const ch = (cp) => String.fromCodePoint(cp);
const hexToBytes = (h) => Uint8Array.from(h.match(/../g), (x) => parseInt(x, 16));

function wallet() {
  const { privateKey, publicKey } = generateKeyPairSync();
  return { privateKey: privateKey.bytes ?? privateKey, publicKey: publicKey.bytes ?? publicKey };
}
const addressOf = (publicKey) => new PublicKeyImpl(publicKey).toAddress();

// The Devikins Legacy Hub's chat sign-in text (its postman, kleverProof.js signInText).
const HUB_SIGN_IN = [
  'Devikins Legacy Hub ' + ch(0x2013) + ' chat sign-in',
  'Postman: devi-postman-test.raphaelrohner.workers.dev',
  '',
  'This is NOT a transaction. It costs nothing and moves nothing.',
  '',
  'It shows that this wallet holds Devikins, for this chat key:',
  'a'.repeat(64),
  '',
  'One-time code: ' + 'b'.repeat(64),
  'Valid until: 2026-10-25T18:00:00Z',
].join('\n');

test('signs like the Klever extension: the chat\'s check accepts it', async () => {
  const w = wallet();
  const address = addressOf(w.publicKey);
  assert.equal(checkMessageText(HUB_SIGN_IN), null);
  const { signatureHex } = signWalletMessage(HUB_SIGN_IN, w.privateKey, address);
  assert.match(signatureHex, /^[0-9a-f]{128}$/);
  // Klever's own check (what the Hub's postman uses)
  assert.equal(await verifyWalletSignedMessage(HUB_SIGN_IN, hexToBytes(signatureHex), w.publicKey), true);
  // the same bytes the Klever extension's signMessage gives (Ed25519 is deterministic)
  const extension = [...signMessageSync(prepareKlvMessage(HUB_SIGN_IN), w.privateKey)].map((b) => b.toString(16).padStart(2, '0')).join('');
  assert.equal(signatureHex, extension);
  // a changed text doesn't match
  assert.equal(await verifyWalletSignedMessage(HUB_SIGN_IN + '!', hexToBytes(signatureHex), w.publicKey), false);
});

test('only the wallet\'s own key signs', () => {
  const w = wallet();
  const other = wallet();
  assert.throws(() => signWalletMessage('hello', w.privateKey, addressOf(other.publicKey)), /doesn't belong to this wallet/);
});

test('a message signature can\'t pass as a transaction signature', () => {
  // Even when the text is the hex of something that looks like a transaction,
  // what's signed is keccak-256 of the PREFIXED text, never blake2b-256 of the bytes.
  const w = wallet();
  const text = '0a20' + 'ab'.repeat(30);
  const { signatureHex } = signWalletMessage(text, w.privateKey, addressOf(w.publicKey));
  const asTransaction = blake2b(hexToBytes(text), { dkLen: 32 });
  assert.equal(verifySignatureSync(asTransaction, hexToBytes(signatureHex), w.publicKey), false);
  assert.equal(verifySignatureSync(blake2b(new TextEncoder().encode(text), { dkLen: 32 }), hexToBytes(signatureHex), w.publicKey), false);
});

test('texts that could hide or rearrange what you read are refused', () => {
  const ok = 'Sign in to the chat';
  assert.equal(checkMessageText(ok), null);
  assert.equal(checkMessageText('Line one\nLine two'), null);
  assert.equal(checkMessageText('Ümlaut, accents ' + ch(0xe9) + ', dashes ' + ch(0x2013) + ' and digits 123'), null);
  assert.match(checkMessageText(''), /no text/);
  assert.match(checkMessageText(undefined), /no text/);
  assert.match(checkMessageText('   \n  '), /empty/);
  assert.match(checkMessageText('x'.repeat(MESSAGE_MAX_CHARS + 1)), /longer than 2000/);
  assert.equal(checkMessageText('x'.repeat(MESSAGE_MAX_CHARS)), null);
  assert.match(checkMessageText(Array(MESSAGE_MAX_LINES + 1).fill('a').join('\n')), /more than 40 lines/);
  for (const cp of [
    0x200b, // zero-width space
    0x200d, // zero-width joiner
    0x202e, // right-to-left override
    0x2066, // left-to-right isolate
    0x200f, // right-to-left mark
    0xfeff, // byte order mark
    0x0009, // tab
    0x000d, // carriage return
    0x0000, // nothing
    0x2028, // line separator
    0x3164, // blank-looking letter
    0xfe0f, // variation selector
    0xe000, // private use
    0x20dd, // enclosing circle
    0xe0041, // tag letter
  ]) {
    assert.match(checkMessageText(`Send ${ch(cp)}100 KLV`) ?? '', /invisible or special/, `U+${cp.toString(16)}`);
  }
  // a lone half of an emoji (broken text)
  assert.match(checkMessageText('broken ' + String.fromCharCode(0xd83d)) ?? '', /invisible or special/);
  // mixed writing directions (Hebrew letters with Latin letters or digits)
  assert.match(checkMessageText(ch(0x05e9) + ch(0x05dc) + ch(0x05d5) + ch(0x05dd) + ' abc') ?? '', /right-to-left/);
  assert.equal(checkMessageText(ch(0x05e9) + ch(0x05dc) + ch(0x05d5) + ch(0x05dd)), null);
  // never signed, even if a screen forgot to check
  const w = wallet();
  assert.throws(() => signWalletMessage(`a${ch(0x202e)}b`, w.privateKey, addressOf(w.publicKey)), /invisible or special/);
});

test('hard-to-read texts are refused too (weekly check, 26 Oct 2026)', () => {
  // strike-through / overlay marks
  assert.match(checkMessageText('Send 1' + ch(0x0336) + '00 KLV') ?? '', /strike through or pile up/);
  assert.match(checkMessageText('a' + ch(0x20e5) + 'b') ?? '', /strike through or pile up/);
  // three or more marks piled on one letter
  assert.match(checkMessageText('e' + ch(0x0301) + ch(0x0302) + ch(0x0303)) ?? '', /strike through or pile up/);
  // one or two marks are normal (accents written as letter + mark)
  assert.equal(checkMessageText('Cafe' + ch(0x0301)), null);
  // spaces other than the normal one
  for (const cp of [0x00a0, 0x2003, 0x3000, 0x202f]) {
    assert.match(checkMessageText(`Pay${ch(cp)}now`) ?? '', /unusual spaces/, `U+${cp.toString(16)}`);
  }
  // empty lines: two in a row are fine, three push text out of sight
  assert.equal(checkMessageText('Top\n\n\nBottom'), null);
  assert.match(checkMessageText('Top\n\n\n\nBottom') ?? '', /more than two empty lines/);
  assert.match(checkMessageText('Top\n \n \n \nBottom') ?? '', /more than two empty lines/);
  // the Hub's real sign-in text still passes
  assert.equal(checkMessageText(HUB_SIGN_IN), null);
});

test('second-opinion review (26 Oct 2026): normal spaces pass, look-alike alphabets in one word are refused', () => {
  // ChatGPT thought the space rule refused normal spaces: it doesn't.
  for (const t of ['hello world', ' leading', 'trailing ', 'two  spaces', 'a b c']) assert.equal(checkMessageText(t), null, t);
  // "Devikins" with a Cyrillic e (U+0435) or a Greek omicron (U+03BF) in "Hub"... in "Login"
  assert.match(checkMessageText('Sign in to D' + ch(0x0435) + 'vikins') ?? '', /mixes Latin letters with letters of another alphabet/);
  assert.match(checkMessageText('L' + ch(0x03bf) + 'gin') ?? '', /mixes Latin letters with letters of another alphabet/);
  // whole words in Cyrillic or Greek next to Latin words are fine
  assert.equal(checkMessageText(ch(0x041f) + ch(0x0440) + ch(0x0438) + ch(0x0432) + ch(0x0435) + ch(0x0442) + ' Devikins'), null);
  assert.equal(checkMessageText(ch(0x03b1) + ch(0x03b2) + ch(0x03b3) + ' abc'), null);
});

test('weekly check (2 Nov 2026): more look-alike alphabets refused in a mixed word; other letters get a warning', () => {
  // A Latin word with an Armenian o (U+0585), a Cherokee A (U+13AA), a Lisu A (U+A4EE),
  // a Canadian-syllabics C (U+1455) or a Coptic o (U+2C9F) is refused, like Cyrillic and Greek.
  for (const cp of [0x0585, 0x13aa, 0xa4ee, 0x1455, 0x2c9f]) {
    assert.match(checkMessageText('L' + ch(cp) + 'gin') ?? '', /mixes Latin letters with letters of another alphabet/, cp.toString(16));
  }
  // A word ENTIRELY in Cyrillic look-alikes ("COPE" as C O P E in Cyrillic) is still allowed
  // (real Russian words look like that too), but the screen warns.
  const cope = ch(0x0421) + ch(0x041e) + ch(0x0420) + ch(0x0415);
  assert.equal(checkMessageText('Sign in to ' + cope), null);
  assert.deepEqual(otherLetters('Sign in to ' + cope), ['Cyrillic']);
  assert.deepEqual(otherLetters(ch(0x0585) + ch(0x0585)), ['Armenian']);
  // "Styled" Latin: fullwidth and mathematical letters
  assert.deepEqual(otherLetters(ch(0xff23) + ch(0xff2f)), ['styled or unusual Latin']);
  assert.deepEqual(otherLetters(ch(0x1d402) + ch(0x1d40e)), ['styled or unusual Latin']);
  // Plain and accented Latin, digits and punctuation: no warning
  assert.deepEqual(otherLetters('Gr' + ch(0xfc) + 'ezi! Caf' + ch(0xe9) + ' 123, ' + ch(0xf1)), []);
  assert.deepEqual(otherLetters(HUB_SIGN_IN), []);
  // several alphabets are all named, once each
  assert.deepEqual(otherLetters(ch(0x03b1) + ' ' + ch(0x0430) + ch(0x0431) + ' ' + ch(0x4f60)), ['Greek', 'Cyrillic', 'Chinese']);
  assert.deepEqual(otherLetters(undefined), []);
});

test('review (2 Nov 2026): Latin-looking special characters get the warning; Georgian and Tifinagh refused in a mixed word', () => {
  const W = ['styled or unusual Latin'];
  // Roman-numeral characters, the Kelvin sign, phonetic letters, small capitals
  assert.deepEqual(otherLetters('Sign in to Dev' + ch(0x2170) + 'kins'), W); // small Roman numeral one
  assert.deepEqual(otherLetters(ch(0x216e) + 'EVIKINS'), W); // Roman numeral 500 (looks like D)
  assert.deepEqual(otherLetters(ch(0x212a) + 'lever'), W); // Kelvin sign
  for (const cp of [0x0251, 0x0261, 0x026a, 0x1d20]) assert.deepEqual(otherLetters('p' + ch(cp) + 'y'), W, cp.toString(16));
  assert.deepEqual(otherLetters('ab' + ch(0x1d7cf)), W); // mathematical bold digit 1
  // mathematical Greek is named Greek
  assert.deepEqual(otherLetters(ch(0x1d6c2)), ['Greek']);
  // ordinary letters still need no warning: German, French, Polish, Turkish, Nordic, Vietnamese
  assert.deepEqual(otherLetters('Gr' + ch(0xfc) + ch(0xdf) + 'e, ' + ch(0xe9) + 't' + ch(0xe9) + ', ' + ch(0x141) + ch(0xf3) + 'd' + ch(0x17a) + ', ' + ch(0x131) + 'stanbul, ' + ch(0xe6) + ch(0xf8) + ch(0xe5) + ', Nguy' + ch(0x1ec5) + 'n 2026'), []);
  // Georgian and Tifinagh look-alikes inside a Latin word are refused
  for (const cp of [0x2d54, 0x10ff]) {
    assert.match(checkMessageText('L' + ch(cp) + 'gin') ?? '', /mixes Latin letters with letters of another alphabet/, cp.toString(16));
  }
});

test('Klever\'s message format, rebuilt by hand: prefix + length in BYTES + text, keccak-256', () => {
  // Independent of @klever/connect-crypto, so a change in that library would be noticed.
  const enc = new TextEncoder();
  for (const text of [HUB_SIGN_IN, 'abc', 'Gr' + ch(0xfc) + 'ezi', ch(0x05e9) + ch(0x05dc) + ch(0x05d5) + ch(0x05dd), ch(0x4f60) + ch(0x597d), 'x'.repeat(2000)]) {
    const bytes = enc.encode(text);
    // (the prefix starts with an invisible byte, 23 = 0x17)
    const expected = keccak_256(new Uint8Array([23, ...enc.encode('Klever Signed Message:\n'), ...enc.encode(String(bytes.length)), ...bytes]));
    assert.deepEqual([...prepareKlvMessage(text)], [...expected], text.slice(0, 20));
  }
  // the length is in bytes, not characters: "Grüezi" is 6 characters but 7 bytes
  assert.equal(enc.encode('Gr' + ch(0xfc) + 'ezi').length, 7);
});

test('SIGN_MESSAGE requests: the text is required and checked; the answer carries the signature', () => {
  const request = (extras) => ({ action: ACTIONS.SIGN_MESSAGE, extras: { protocolVersion: PROTOCOL_VERSION, ...extras } });
  assert.equal(checkRequest(request({ text: 'Sign in' })), null);
  assert.equal(checkRequest(request({})).code, ERRORS.INVALID_REQUEST);
  const hidden = checkRequest(request({ text: `a${ch(0x200b)}b` }));
  assert.equal(hidden.code, ERRORS.INVALID_REQUEST);
  assert.match(hidden.message, /invisible or special/);
  assert.deepEqual(
    messageSignedReply(request({ text: 'x', requestId: 'r-1' }), 'klv1abc', { signatureHex: 'ff' }),
    { status: 'ok', address: 'klv1abc', signature: 'ff', requestId: 'r-1' },
  );
});

test('the Android side knows SIGN_MESSAGE and its "text" value', () => {
  const dir = '../modules/klv-signer-requests/android/src/main/java/com/raphaelrohner/klvsigner/requests/';
  const kt = readFileSync(fileURLToPath(new URL(dir + 'SignerProtocol.kt', import.meta.url)), 'utf8');
  const activity = readFileSync(fileURLToPath(new URL(dir + 'SignRequestActivity.kt', import.meta.url)), 'utf8');
  assert.ok(kt.includes(`const val ACTION_SIGN_MESSAGE = "${ACTIONS.SIGN_MESSAGE}"`));
  assert.match(kt, /EXTRA_TEXT to \d+/);
  assert.ok(activity.includes('SignerProtocol.ACTION_SIGN_MESSAGE'));
});

test('review (jenniferseward, 21 Nov 2026): mixed Latin/Cyrillic plus zero-width is refused before anything is shown', () => {
  // The reviewer's case: a word mixing a Cyrillic e into Latin, plus a zero-width space.
  // checkRequest runs when the request arrives, before the approval screen; a refused
  // text never reaches the screen, and signWalletMessage refuses it again.
  const request = { action: ACTIONS.SIGN_MESSAGE, extras: { protocolVersion: PROTOCOL_VERSION, text: `Sign in to D${ch(0x0435)}vikins${ch(0x200b)}` } };
  assert.equal(checkRequest(request).code, ERRORS.INVALID_REQUEST);
  for (const zw of [0x200b, 0x200c, 0x200d, 0x2060, 0xfeff]) {
    assert.notEqual(checkMessageText(`Sign${ch(zw)} in`), null, zw.toString(16));
  }
  assert.throws(() => signWalletMessage(`D${ch(0x0435)}vikins`, new Uint8Array(32), 'klv1x'), /mixes Latin/);
});

test('characterView (21 Nov 2026): non-plain characters become codes, plain ones stay', () => {
  const view = characterView(`Sign in to D${ch(0x0435)}vikins\nGr${ch(0xfc)}${ch(0xfc)}`);
  assert.deepEqual(view.parts, [
    { plain: 'Sign in to D' }, { code: 'U+0435' }, { plain: 'vikins' }, { code: 'U+000A', lineBreak: true },
    { plain: 'Gr' }, { code: 'U+00FC' }, { code: 'U+00FC' },
  ]);
  assert.deepEqual(view.special.map((c) => [c.code, c.what, c.bytes, c.count]), [
    ['U+0435', 'Cyrillic letter', 'd0 b5', 1],
    ['U+000A', 'line break', '0a', 1],
    ['U+00FC', 'Latin letter with accent', 'c3 bc', 2],
  ]);
  // Plain keyboard text: nothing special, one plain part.
  assert.deepEqual(characterView('Hello, World! 123'), { parts: [{ plain: 'Hello, World! 123' }], special: [] });
  // Characters outside the basic plane get 5-digit codes and their 4 UTF-8 bytes.
  const math = characterView(String.fromCodePoint(0x1d402));
  assert.equal(math.special[0].code, 'U+1D402');
  assert.equal(math.special[0].bytes, 'f0 9d 90 82');
  assert.equal(math.special[0].what, 'looks like "C" (styled or letter-like character)');
  // The codes always add up to exactly the signed text, character by character.
  const sample = `a${ch(0x0430)}${ch(0x2167)} ${ch(0x0663)}${ch(0xb2)}\n${ch(0x20ac)}`;
  const rebuilt = characterView(sample).parts.map((p) => (p.plain ?? String.fromCodePoint(parseInt(p.code.slice(2), 16)))).join('');
  assert.equal(rebuilt, sample);
});

test('weekly check (23 Nov 2026): codes can\'t be faked, and look-alikes are labelled as such', () => {
  // The brackets around a code aren't plain keyboard characters, so an app that writes
  // "⟨U+0435⟩" into its text gets its brackets shown as codes too – a fake never looks real.
  for (const b of [CODE_OPEN, CODE_CLOSE]) {
    const cp = b.codePointAt(0);
    assert.ok(cp < 0x20 || cp > 0x7e, 'bracket must not be a plain keyboard character');
  }
  const fake = characterView(`D${CODE_OPEN}U+0435${CODE_CLOSE}vikins`);
  assert.deepEqual(fake.parts.map((p) => p.code || p.plain), ['D', 'U+27E8', 'U+0435', 'U+27E9', 'vikins']);
  // With plain [ ] it would have been one innocent-looking plain part – that's the old problem.
  assert.deepEqual(characterView('D[U+0435]vikins').parts, [{ plain: 'D[U+0435]vikins' }]);
  // Labels: say what a styled character looks like; name unusual Latin letters as such.
  const what = (c) => characterView(c).special[0].what;
  assert.equal(what('\u24B9'), 'looks like "D" (styled or letter-like character)'); // Ⓓ
  assert.equal(what('\u2167'), 'looks like "VIII" (styled or letter-like character)'); // Ⅷ
  assert.equal(what('\uFF11'), 'looks like "1" (styled or letter-like character)'); // fullwidth 1
  assert.match(what('\u01C0'), /^unusual Latin letter/); // ǀ (looks like l)
  assert.match(what('\uA731'), /^unusual Latin letter/); // small-capital s
  assert.equal(what('\u00E9'), 'Latin letter with accent'); // é
  assert.equal(what('\u0663'), 'digit that isn\'t 0–9'); // Arabic-Indic 3
});

test('look-alikes (weekly check 7 Dec 2026): warning and label for every one, same helper', () => {
  const W = ['styled or unusual Latin'];
  const what = (c) => characterView(c).special[0].what;
  // [character, what it imitates] – each from the report of 7 Dec 2026
  const cases = [
    ['Ⓓ', 'D'],      // Ⓓ circled
    [ch(0x1F133), 'D'],   // 🄳 squared
    [ch(0x1F173), 'D'],   // 🅳 negative squared (no Unicode plain form)
    [ch(0x1F153), 'D'],   // 🅓 negative circled
    [ch(0x1F1E9), 'D'],   // 🇩 regional-indicator (flag) letter
    ['¹', '1'],      // ¹
    ['²', '2'],      // ²
    ['⒈', '1.'],     // ⒈
    ['⑴', '(1)'],    // ⑴
    ['❶', '1'],      // ❶
    ['❿', '10'],     // ❿
    ['➀', '1'],      // ➀
    ['➊', '1'],      // ➊
    ['፩', '1'],      // ፩ Ethiopic one
    ['፱', '9'],      // ፱ Ethiopic nine
  ];
  for (const [c, plain] of cases) {
    const code = c.codePointAt(0).toString(16);
    assert.equal(looksLike(c), plain, code);
    assert.equal(what(c), `looks like "${plain}" (styled or letter-like character)`, code);
    assert.deepEqual(otherLetters('Sign in ' + c), W, code);
  }
  // ǀ and ꜱ: no plain form, but now in the warning's "unusual Latin" list
  assert.deepEqual(otherLetters('Dev' + 'ǀ' + 'kins'), W); // ǀ looks like l
  assert.deepEqual(otherLetters('Klever' + 'ꜱ'), W);        // ꜱ looks like s
  // Plain and normal text stays without a warning or look-alike
  for (const c of ['D', '1', '.', ' ', 'é', 'ü', 'ß', 'ø', 'æ', 'ı', '½', '€']) {
    assert.equal(looksLike(c), null, c);
  }
  assert.deepEqual(otherLetters('Gr' + ch(0xfc) + ch(0xdf) + 'e 2026, 5 ' + ch(0x20ac) + ', ' + ch(0xbd)), []);
  assert.equal(looksLike(''), null);
  assert.equal(looksLike(undefined), null);
});

test('look-alikes, completed (extra check 8 Dec 2026): every circled/squared number and letter', () => {
  const W = ['styled or unusual Latin'];
  const what = (c) => characterView(c).special[0].what;
  const cases = [
    ['⓿', '0'], ['⓫', '11'], ['⓴', '20'],   // ⓿ ⓫ ⓴
    ['⓵', '1'], ['⓾', '10'],                     // ⓵ ⓾
    ['㉈', '10'], ['㉏', '80'],                    // ㉈ ㉏
    [ch(0x1F10B), '0'], [ch(0x1F10C), '0'],                // 🄋 🄌
    [ch(0x1F18A), 'P'], [ch(0x1F1A5), 'd'],                // 🆊 🆥
    ['➓', '10'], ['፱', '9'],                     // ➓ ፱ (counting still right)
  ];
  for (const [c, plain] of cases) {
    const code = c.codePointAt(0).toString(16);
    assert.equal(looksLike(c), plain, code);
    assert.equal(what(c), `looks like "${plain}" (styled or letter-like character)`, code);
    assert.deepEqual(otherLetters('Sign in ' + c), W, code);
  }
  // Every code in the double-circled and negative-circled runs counts up correctly
  for (let i = 0; i < 10; i++) assert.equal(looksLike(String.fromCodePoint(0x24F5 + i)), String(i + 1));
  for (let i = 0; i < 10; i++) assert.equal(looksLike(String.fromCodePoint(0x24EB + i)), String(i + 11));
  // ⱻ (small capital turned e, Latin Extended-C) warns like ꜱ
  assert.deepEqual(otherLetters('K' + 'ⱻ' + 'ver'), W);
  // ™ ª º: Unicode short forms of letters – warned, labelled with their plain form
  assert.deepEqual(otherLetters('Klever' + '™'), W);
  assert.deepEqual(otherLetters('1' + 'ª'), W);
  assert.deepEqual(otherLetters('1' + 'º'), W);
  assert.equal(what('™'), 'looks like "TM" (styled or letter-like character)');
  // ß ø æ: ordinary letters of other languages – calm label, no warning
  for (const c of ['ß', 'ø', 'æ']) {
    assert.equal(what(c), 'Latin letter beyond A–Z (e.g. ß, ø, æ)', c);
    assert.deepEqual(otherLetters('a' + c), [], c);
  }
  // the worrying wording stays for real look-alikes
  assert.match(what('ǀ'), /^unusual Latin letter/);
  assert.match(what('ꜱ'), /^unusual Latin letter/);
});

test('warning and label agree for EVERY character (second extra check 8 Dec 2026)', () => {
  // Calm labels never come with the yellow warning, and worrying labels never come
  // without it – checked over all of Unicode up to U+1FFFF, so a new gap between the
  // two can't hide in some corner of it.
  const what = (c) => characterView(c).special[0].what;
  const worrying = (w) => w.startsWith('looks like') || w.startsWith('unusual Latin');
  const calm = (w) => w === 'Latin letter with accent' || w.startsWith('Latin letter beyond');
  const disagree = [];
  for (let cp = 0x80; cp <= 0x1FFFF; cp++) {
    if (cp >= 0xD800 && cp <= 0xDFFF) continue;
    const c = String.fromCodePoint(cp);
    if (/[\p{M}\p{C}\p{Z}]/u.test(c)) continue; // marks, controls, spaces: refused or not letters
    const w = what(c);
    const warned = otherLetters('a' + c).length > 0;
    if ((worrying(w) && !warned) || (calm(w) && warned)) disagree.push(cp.toString(16));
  }
  assert.deepEqual(disagree, []);
  // the cases from the report
  for (const c of ['Ɩ', 'Ƽ', 'ƅ', 'ȷ', 'ĸ', 'ŀ', 'ǆ']) { // Ɩ Ƽ ƅ ȷ ĸ ŀ ǆ
    assert.deepEqual(otherLetters('a' + c), ['styled or unusual Latin'], c);
    assert.match(what(c), /^unusual Latin letter/, c);
  }
  for (const [c, plain] of [[ch(0x1F101), '0,'], [ch(0x1F10A), '9,'], [ch(0x1F10D), '0'], ['㏂', 'a.m.'], ['㏘', 'p.m.'], ['℅', 'c/o']]) {
    assert.equal(looksLike(c), plain, c.codePointAt(0).toString(16));
    assert.deepEqual(otherLetters('a' + c), ['styled or unusual Latin'], c);
  }
  assert.equal(looksLike(ch(0x1F12A)), '〔S〕'); // 🄪 → 〔S〕
  // ordinary letters stay calm and unwarned; ½ stays a number sign
  for (const c of ['ß', 'ẞ', 'ø', 'æ', 'œ', 'ð', 'þ', 'ł', 'đ', 'ħ', 'ŋ', 'ı']) {
    assert.deepEqual(otherLetters('a' + c), [], c);
    assert.equal(what(c), 'Latin letter beyond A–Z (e.g. ß, ø, æ)', c);
  }
  assert.equal(what('½'), 'number sign (e.g. ½ or ¾)');
});
