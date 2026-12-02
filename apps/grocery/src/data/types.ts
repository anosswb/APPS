export type FetchFail = 'offline' | 'timeout' | 'server' | 'parse';
export type Fetched<T> = { ok: true; data: T; cached: boolean; at: number } | { ok: false; error: FetchFail };
