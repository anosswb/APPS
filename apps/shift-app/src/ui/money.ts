/** Dollars as they are written on the screen. */
const cents = (n: number) => Math.round(n * 1e4) / 1e4; // drops the tiny noise of computer sums before rounding
export const money = (n: number) => `$${Math.abs(cents(n)).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`;
/** Without cents, for a price tag. */
export const dollars = (n: number) => `$${Math.round(Math.abs(n))}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
export const r1 = (n: number) => Math.round(n * 10) / 10;
