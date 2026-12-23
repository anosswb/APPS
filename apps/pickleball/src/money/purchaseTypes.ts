export type BuyResult = 'bought' | 'cancelled' | 'pending' | 'failed';

export interface Purchases {
  /** Connect to the store and ask what is owned. Safe to call again; never throws. */
  start(): Promise<void>;
  /** true only when a real purchase can be made right now, and what this person owns is known */
  available(): boolean;
  /** does the store say this person owns the unlock? Throws when the store cannot be reached. */
  owns(): Promise<boolean>;
  /** the price as the store shows it to this person, or null */
  price(): Promise<string | null>;
  buy(): Promise<BuyResult>;
  restore(): Promise<boolean>;
}
