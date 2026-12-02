export type FetchFail = 'offline' | 'timeout' | 'server' | 'parse';
export type Fetched<T> = { ok: true; data: T; cached: boolean; at: number; /** The refresh failed; this is the last good answer. */ stale?: boolean } | { ok: false; error: FetchFail };
