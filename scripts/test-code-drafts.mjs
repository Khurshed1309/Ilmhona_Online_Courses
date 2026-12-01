import assert from 'node:assert/strict';
import {
  acknowledgeCodeDraft, claimGuestDraftHandoff, completeGuestDraftHandoff, createCodeDraft, guestDraftKey,
  hasCodeDraftConflict, parseCodeDraft, prepareGuestDraftHandoff, readCodeDraft,
  readDraftRecovery, readGuestDraftHandoff, saveDraftRecovery, userDraftKey, writeCodeDraft,
} from '../src/lib/code-drafts.ts';

function storage() {
  const values = new Map();
  return {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: key => values.delete(key),
  };
}

const serverCode = 'print(2)';
const localCode = 'print(3)';
const base = 'print(1)';
const timestamp = '2026-11-30T00:00:00.000Z';
const local = createCodeDraft(localCode, base, timestamp, 123);
assert.equal(hasCodeDraftConflict(local, serverCode), true, 'A changed server version must not be silently replaced.');
assert.equal(hasCodeDraftConflict(local, base), false, 'An unfinished draft still wins over its unchanged server base.');
assert.equal(hasCodeDraftConflict(local, localCode), false, 'Identical source needs no conflict prompt.');
assert.equal(hasCodeDraftConflict(local, null), false, 'A first local draft has no server conflict.');
assert.equal(hasCodeDraftConflict(parseCodeDraft(''), serverCode), true, 'An empty legacy draft remains a real candidate.');
assert.equal(parseCodeDraft('').code, '');
assert.equal(parseCodeDraft('print("legacy")').code, 'print("legacy")');
assert.equal(parseCodeDraft('{"version":1,"code":42}'), null);
assert.deepEqual(parseCodeDraft(JSON.stringify(local)), local);

const session = storage();
const target = '/student/lesson/python-265081?step=15';
const stepId = 'task-15';
const guestKey = guestDraftKey(stepId);
assert.equal(prepareGuestDraftHandoff({ stepId, returnTo: target, code: '' }, session), true);
assert.equal(readCodeDraft(session, guestKey).code, '', 'Signing in preserves an intentionally empty editor.');
assert.equal(readGuestDraftHandoff('student-a', stepId, target, session), null, 'An anonymous ticket cannot be adopted without an authenticated claim.');
claimGuestDraftHandoff('student-a', '/student/dashboard', session);
assert.equal(readGuestDraftHandoff('student-a', stepId, target, session), null, 'A different return route cannot claim the ticket.');
claimGuestDraftHandoff('student-a', target, session);
const handoff = readGuestDraftHandoff('student-a', stepId, target, session);
assert.equal(handoff.draft.code, '');
assert.equal(readGuestDraftHandoff('student-b', stepId, target, session), null, 'The next account in this tab must not receive the previous account’s draft.');
claimGuestDraftHandoff('student-b', target, session);
assert.equal(readGuestDraftHandoff('student-a', stepId, target, session).owner, 'student-a', 'A claimed ticket cannot be rebound.');
assert.equal(readGuestDraftHandoff('student-a', 'other-step', target, session), null);
completeGuestDraftHandoff(handoff, session);
assert.equal(readGuestDraftHandoff('student-a', stepId, target, session), null, 'Adoption is one-time.');
assert.equal(session.getItem(guestKey), null);

assert.equal(prepareGuestDraftHandoff({ stepId, returnTo: target, code: localCode }, session), true);
claimGuestDraftHandoff('student-a', target, session);
const olderHandoff = readGuestDraftHandoff('student-a', stepId, target, session);
writeCodeDraft(session, guestKey, createCodeDraft('new guest code', null, null));
completeGuestDraftHandoff(olderHandoff, session);
assert.equal(readCodeDraft(session, guestKey).code, 'new guest code', 'Consuming an old ticket must not erase a newer guest edit.');
assert.equal(prepareGuestDraftHandoff({ stepId, returnTo: '//example.com', code: localCode }, session), false);
assert.equal(prepareGuestDraftHandoff({ stepId, returnTo: '/student/lesson/\\example', code: localCode }, session), false);

const blocked = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); }, removeItem() { throw new Error('blocked'); } };
assert.equal(readCodeDraft(blocked, guestKey), null);
assert.equal(prepareGuestDraftHandoff({ stepId, returnTo: target, code: localCode }, blocked), false, 'Do not navigate away from unsaved guest code when storage is blocked.');
assert.equal(prepareGuestDraftHandoff({ stepId, returnTo: target }, blocked), true, 'A read-only visitor needs no draft transfer.');
assert.doesNotThrow(() => claimGuestDraftHandoff('student-a', target, blocked));

const owned = storage();
const ownerKey = userDraftKey('student-a', stepId);
writeCodeDraft(owned, ownerKey, local);
assert.equal(readCodeDraft(owned, userDraftKey('student-b', stepId)), null);
assert.equal(saveDraftRecovery(owned, ownerKey, [local, local, createCodeDraft('', base, timestamp)]).saved, true);
assert.deepEqual(readDraftRecovery(owned, ownerKey).map(item => item.code), [localCode, '']);
assert.deepEqual(readDraftRecovery(owned, userDraftKey('student-b', stepId)), []);

const lateAcknowledgement = '2026-11-30T00:05:00.000Z';
const newerAcknowledgement = '2026-11-30T00:10:00.000Z';
const nextEditorDraft = createCodeDraft('print("new editor")', base, timestamp, 456);
writeCodeDraft(owned, ownerKey, nextEditorDraft);
assert.equal(acknowledgeCodeDraft(owned, ownerKey, serverCode, lateAcknowledgement, local), true);
assert.equal(readCodeDraft(owned, ownerKey).code, nextEditorDraft.code, 'A late response never writes the old editor’s source over a newer draft.');
assert.equal(readCodeDraft(owned, ownerKey).updatedAt, nextEditorDraft.updatedAt, 'A server acknowledgement does not pretend to be an edit.');
assert.equal(readCodeDraft(owned, ownerKey).baseCode, serverCode, 'The surviving draft is based on this tab’s submitted source.');
acknowledgeCodeDraft(owned, ownerKey, 'newest server', newerAcknowledgement);
acknowledgeCodeDraft(owned, ownerKey, serverCode, lateAcknowledgement);
assert.equal(readCodeDraft(owned, ownerKey).baseCode, 'newest server', 'Out-of-order responses cannot regress the confirmed server version.');
assert.equal(acknowledgeCodeDraft(blocked, ownerKey, serverCode, lateAcknowledgement, local), false);

const recoveryBlocked = {
  ...owned,
  setItem(key, value) {
    if (key.endsWith(':recovery')) throw new Error('quota');
    owned.setItem(key, value);
  },
};
const beforeRecovery = readCodeDraft(owned, ownerKey);
const recoveryFailure = saveDraftRecovery(recoveryBlocked, ownerKey, [beforeRecovery]);
assert.equal(recoveryFailure.saved, false, 'The editor must not replace the sole copy when recovery storage rejects the write.');
assert.deepEqual(recoveryFailure.drafts, [beforeRecovery]);
assert.deepEqual(readCodeDraft(owned, ownerKey), beforeRecovery);
const primaryBlocked = {
  ...owned,
  setItem(key, value) {
    if (key === ownerKey) throw new Error('quota');
    owned.setItem(key, value);
  },
};
const chosen = createCodeDraft('restored source', serverCode, lateAcknowledgement);
assert.equal(saveDraftRecovery(primaryBlocked, ownerKey, [beforeRecovery, chosen]).saved, true);
assert.equal(writeCodeDraft(primaryBlocked, ownerKey, chosen), false);
assert.deepEqual(readDraftRecovery(primaryBlocked, ownerKey).map(item => item.code), [beforeRecovery.code, chosen.code], 'Both choices survive a failed primary write after archiving.');
console.log('Code drafts passed: legacy/empty drafts, server conflicts, account-scoped handoff, late acknowledgements, recovery and blocked storage.');
