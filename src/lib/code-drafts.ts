export interface CodeDraft {
  version: 1;
  code: string;
  updatedAt: number | null;
  baseCode: string | null;
  baseUpdatedAt: string | null;
}

export interface DraftStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface GuestDraftHandoff {
  version: 1;
  stepId: string;
  returnTo: string;
  createdAt: number;
  owner: string | null;
  draft: CodeDraft;
}

const HANDOFF_KEY = 'ilmhona-code-handoff';
const HANDOFF_LIFETIME = 30 * 60 * 1000;

export const userDraftKey = (owner: string, stepId: string) => `ilmhona-draft:${owner}:${stepId}`;
export const guestDraftKey = (stepId: string) => `ilmhona-guest-draft:${stepId}`;

export function createCodeDraft(code: string, baseCode: string | null, baseUpdatedAt: string | null, now = Date.now()): CodeDraft {
  return { version: 1, code, updatedAt: now, baseCode, baseUpdatedAt };
}

export function parseCodeDraft(value: string | null): CodeDraft | null {
  if (value === null) return null;
  try {
    const record = JSON.parse(value);
    if (record && typeof record === 'object' && record.version === 1) {
      if (typeof record.code !== 'string' || !(record.updatedAt === null || (typeof record.updatedAt === 'number' && Number.isFinite(record.updatedAt)))
        || !(record.baseCode === null || typeof record.baseCode === 'string')
        || !(record.baseUpdatedAt === null || typeof record.baseUpdatedAt === 'string')) return null;
      return { version: 1, code: record.code, updatedAt: record.updatedAt, baseCode: record.baseCode, baseUpdatedAt: record.baseUpdatedAt };
    }
  } catch { /* Existing drafts were stored as plain source code. */ }
  return { version: 1, code: value, updatedAt: null, baseCode: null, baseUpdatedAt: null };
}

export function readCodeDraft(storage: DraftStorage | undefined, key: string): CodeDraft | null {
  try { return storage ? parseCodeDraft(storage.getItem(key)) : null; } catch { return null; }
}

export function writeCodeDraft(storage: DraftStorage | undefined, key: string, draft: CodeDraft): boolean {
  try {
    if (!storage) return false;
    storage.setItem(key, JSON.stringify(draft));
    return true;
  } catch { return false; }
}

export function isNewerServerVersion(incoming: string, current: string | null): boolean {
  const next = Date.parse(incoming);
  const previous = current === null ? NaN : Date.parse(current);
  return Number.isFinite(next) && (!Number.isFinite(previous) || next >= previous);
}

// A late submission may belong to an editor that has already been replaced.
export function acknowledgeCodeDraft(storage: DraftStorage | undefined, key: string, baseCode: string, baseUpdatedAt: string, fallback?: CodeDraft): boolean {
  const draft = readCodeDraft(storage, key) ?? fallback;
  if (!draft) return true;
  if (!isNewerServerVersion(baseUpdatedAt, draft.baseUpdatedAt)) return true;
  return writeCodeDraft(storage, key, { ...draft, baseCode, baseUpdatedAt });
}

// Compare the server version the draft was based on, not clocks on two devices.
export function hasCodeDraftConflict(draft: CodeDraft, userCode: string | null): boolean {
  return userCode !== null && draft.code !== userCode && draft.baseCode !== userCode;
}

export function sessionDraftStorage(): DraftStorage | undefined {
  try { return typeof window === 'undefined' ? undefined : window.sessionStorage; } catch { return undefined; }
}

export function localDraftStorage(): DraftStorage | undefined {
  try { return typeof window === 'undefined' ? undefined : window.localStorage; } catch { return undefined; }
}

function readHandoff(storage: DraftStorage | undefined, now = Date.now()): GuestDraftHandoff | null {
  try {
    const raw = storage?.getItem(HANDOFF_KEY);
    if (!raw) return null;
    const item = JSON.parse(raw);
    if (!item || item.version !== 1 || typeof item.stepId !== 'string' || typeof item.returnTo !== 'string'
      || !(item.owner === null || typeof item.owner === 'string') || typeof item.createdAt !== 'number'
      || !Number.isFinite(item.createdAt) || item.createdAt > now
      || (item.owner === null && now - item.createdAt > HANDOFF_LIFETIME)) return null;
    const draft = parseCodeDraft(JSON.stringify(item.draft));
    if (!draft || item.draft?.version !== 1) return null;
    return { version: 1, stepId: item.stepId, returnTo: item.returnTo, createdAt: item.createdAt, owner: item.owner, draft };
  } catch { return null; }
}

export function prepareGuestDraftHandoff({ stepId, returnTo, code }: {
  stepId: string;
  returnTo: string;
  code?: string;
}, storage = sessionDraftStorage()): boolean {
  if (!returnTo.startsWith('/student/lesson/') || /[\\\u0000-\u001f\u007f]/.test(returnTo)) return false;
  const existing = readCodeDraft(storage, guestDraftKey(stepId));
  if (code === undefined && !existing) {
    try { storage?.removeItem(HANDOFF_KEY); } catch { /* No code needs transferring. */ }
    return true;
  }
  const draft = code === undefined ? existing! : createCodeDraft(code, null, null);
  if (!writeCodeDraft(storage, guestDraftKey(stepId), draft)) return false;
  try {
    storage!.setItem(HANDOFF_KEY, JSON.stringify({ version: 1, stepId, returnTo, createdAt: Date.now(), owner: null, draft } satisfies GuestDraftHandoff));
    return true;
  } catch { return false; }
}

export function claimGuestDraftHandoff(owner: string, returnTo: string | null, storage = sessionDraftStorage()): void {
  const handoff = readHandoff(storage);
  if (!owner || !handoff || handoff.owner !== null || handoff.returnTo !== returnTo) return;
  try { storage!.setItem(HANDOFF_KEY, JSON.stringify({ ...handoff, owner })); } catch { /* Leave the guest copy intact. */ }
}

export function readGuestDraftHandoff(owner: string, stepId: string, returnTo: string, storage = sessionDraftStorage()): GuestDraftHandoff | null {
  const handoff = readHandoff(storage);
  return handoff?.owner === owner && handoff.stepId === stepId && handoff.returnTo === returnTo ? handoff : null;
}

export function completeGuestDraftHandoff(handoff: GuestDraftHandoff, storage = sessionDraftStorage()): void {
  const current = readHandoff(storage);
  if (!current || current.owner !== handoff.owner || current.stepId !== handoff.stepId || current.createdAt !== handoff.createdAt) return;
  try {
    storage!.removeItem(HANDOFF_KEY);
    const guest = readCodeDraft(storage, guestDraftKey(handoff.stepId));
    if (guest?.code === handoff.draft.code) storage!.removeItem(guestDraftKey(handoff.stepId));
  } catch { /* A retained ticket is still scoped to the same account and lesson. */ }
}

export function readDraftRecovery(storage: DraftStorage | undefined, key: string): CodeDraft[] {
  try {
    const records = JSON.parse(storage?.getItem(`${key}:recovery`) || '[]');
    return Array.isArray(records) ? records.filter(item => item?.version === 1).map(item => parseCodeDraft(JSON.stringify(item))).filter((item): item is CodeDraft => item !== null) : [];
  } catch { return []; }
}

export function saveDraftRecovery(storage: DraftStorage | undefined, key: string, drafts: CodeDraft[]): { drafts: CodeDraft[]; saved: boolean } {
  const unique = drafts.filter((draft, index) => drafts.findIndex(item => item.code === draft.code) === index);
  try {
    if (!storage) return { drafts: unique, saved: unique.length === 0 };
    storage.setItem(`${key}:recovery`, JSON.stringify(unique));
    return { drafts: unique, saved: true };
  } catch { return { drafts: unique, saved: unique.length === 0 }; }
}
