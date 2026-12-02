// The background store page reader: shared types. Pure, no network (the WebView host lives in src/data/pageReader.tsx).
export type PageStoreId = 'walmart' | 'target' | 'kroger' | 'aldi' | 'cvs' | 'walgreens';

export interface PageProduct {
  store: PageStoreId;
  name: string;
  /** The price a visitor pays now (sale price when there is one). Never a price range. */
  price: number;
  /** The regular price when the page shows a sale; null/undefined otherwise. */
  wasPrice?: number | null;
  /** Pack size as the page writes it ("12 ct", "11 oz"), when the page has it. */
  size?: string | null;
  url: string;
  image?: string | null;
}
