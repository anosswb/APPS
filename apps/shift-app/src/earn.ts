/**
 * Money that answers a question: what have I made so far this shift, what is an extra shift worth, when do I reach my goal.
 * All of it is an estimate before taxes from the worker's own numbers, using the same rules as the Pay tab.
 */
import { addDays, todayKey, weekday } from './core/dates';
import { DayBook, dayOn, Plan, WorkDay } from './core/days';
import { clockKey } from './core/now';
import { payByRules } from './core/payrules';
import { lunchOf, payPlan, planOf, rulesOf, Saved } from './store';

const sunday = (key: string) => addDays(key, -weekday(key));
export function grossOf(d: Saved, plan: Plan, start: string, end: string): number {
  return payByRules(plan, rulesOf(d.pay), { rate: d.pay.rate, weekStarts: 0 }, start, end).gross ?? 0;
}

export interface Live {
  key: string;
  /** minutes since clock-in, with the seconds as a fraction */
  worked: number;
  /** null until an hourly rate is typed */
  earned: number | null;
  /** what the hour being worked right now pays */
  perHour: number | null;
}

/** The shift going on now, from the clock-in. null when nobody is clocked in, or the clock-out was forgotten (over 26 hours). */
export function liveOf(d: Saved, now: Date): Live | null {
  const today = todayKey(now);
  const key = clockKey(d.log, today);
  const l = d.log[key];
  if (!l || l.out !== null) return null;
  const minutes = now.getHours() * 60 + now.getMinutes() + now.getSeconds() / 60 + (key === today ? 0 : 1440);
  const worked = minutes - l.in;
  if (worked < 0 || worked > 26 * 60) return null;
  if (d.pay.rate <= 0) return { key, worked, earned: null, perHour: null };
  const base = payPlan(d, today, false).book;
  const before = grossOf(d, { book: base }, sunday(key), key);
  const marks = l.holiday || d.tags[key] === 'holiday' ? ['holiday'] : undefined;
  const at = (w: number) => {
    // Lunch is taken off little by little just before the 6 hours, so the counter pauses and never goes down.
    const lunch = l.noLunch ? 0 : d.pay.lunch;
    const off = Math.min(lunch, Math.max(0, w - (360 - lunch)));
    const day: WorkDay = { kind: 'work', start: l.in, end: l.in + Math.max(w, 0.0001), breakMin: off, marks };
    return grossOf(d, { book: { ...base, [key]: day } }, sunday(key), key) - before;
  };
  const earned = at(worked);
  return { key, worked, earned, perHour: (at(worked + 1) - earned) * 60 };
}

/** What one more shift on `key` adds to that week, with the overtime it causes. null without a rate or on a work day. */
export function worthOf(d: Saved, today: string, key: string): { money: number; hours: number; weekHours: number } | null {
  if (d.pay.rate <= 0 || key < today || d.log[key]) return null;
  const plan = payPlan(d, today, true);
  if (plan.book[key]) return null;
  const len = d.shift.end > d.shift.start ? d.shift.end - d.shift.start : d.shift.end - d.shift.start + 1440;
  const marks = d.tags[key] === 'holiday' ? ['holiday'] : undefined;
  const extra: DayBook = { ...plan.book, [key]: { kind: 'work', start: d.shift.start, end: d.shift.end, breakMin: lunchOf(d.pay, len), marks } };
  const a = sunday(key), b = addDays(a, 6), o = { rate: d.pay.rate, weekStarts: 0 };
  const was = payByRules(plan, rulesOf(d.pay), o, a, b), is = payByRules({ book: extra }, rulesOf(d.pay), o, a, b);
  return { money: (is.gross ?? 0) - (was.gross ?? 0), hours: is.hours - was.hours, weekHours: is.hours };
}

/** The coming days that are not work days, with what a shift on each would add. */
export function openShifts(d: Saved, today: string, days = 14): { key: string; money: number; weekHours: number }[] {
  const out: { key: string; money: number; weekHours: number }[] = [];
  for (let i = 0; i < days; i++) {
    const key = addDays(today, i);
    const w = worthOf(d, today, key);
    if (w) out.push({ key, money: w.money, weekHours: w.weekHours });
  }
  return out;
}

export interface GoalState { saved: number; part: number; left: number; shifts: number | null; by: string | null }

/** How far the goal is, how many usual shifts are left, and the day it is reached with the work days known so far. */
export function goalOf(d: Saved, today: string): GoalState | null {
  const g = d.goal;
  if (!g || d.pay.rate <= 0) return null;
  const share = g.share / 100;
  const saved = grossOf(d, payPlan(d, today, false), g.from, today) * share;
  const left = Math.max(0, g.amount - saved);
  const planned = payPlan(d, today, true);
  let by: string | null = null;
  if (left > 0) for (let i = 0; i <= 62 && !by; i++) if (planned.book[addDays(today, i)] && grossOf(d, planned, g.from, addDays(today, i)) * share >= g.amount) by = addDays(today, i);
  const one = grossOf(d, { book: { '2026-01-07': { kind: 'work', start: d.shift.start, end: d.shift.end } } }, '2026-01-07', '2026-01-07') * share;
  return { saved, part: Math.min(1, saved / g.amount), left, shifts: one > 0 ? Math.ceil(left / one) : null, by };
}

/** The work days shown on the calendar, for the parts of the app that only need the plan. */
export const isWork = (d: Saved, key: string) => dayOn(planOf(d), key)?.kind === 'work';
