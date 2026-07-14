/**
 * Streak calculation logic.
 * Tracks consecutive days where treatment was applied.
 */
import type { TreatmentSession } from "@/shared/types";
import { todayISO, addDays, diffDays } from "@/shared/lib/date";

/**
 * Calculate the current streak based on session data.
 * A streak is broken if yesterday was not applied.
 * Today can still count if applied.
 */
export function calculateStreak(sessions: TreatmentSession[]): {
  currentStreak: number;
  longestStreak: number;
} {
  if (sessions.length === 0) {
    return { currentStreak: 0, longestStreak: 0 };
  }

  // Get unique applied dates, sorted descending
  const appliedDates = sessions
    .filter((s) => s.status === "applied" || s.appliedAt !== null)
    .map((s) => s.date)
    .filter((v, i, a) => a.indexOf(v) === i)
    .sort()
    .reverse();

  if (appliedDates.length === 0) {
    return { currentStreak: 0, longestStreak: 0 };
  }

  const today = todayISO();

  // Calculate all streaks
  let longestStreak = 1;
  let tempStreak = 1;

  for (let i = 0; i < appliedDates.length - 1; i++) {
    const current = appliedDates[i];
    const next = appliedDates[i + 1];

    if (diffDays(next, current) === 1) {
      tempStreak++;
    } else {
      longestStreak = Math.max(longestStreak, tempStreak);
      tempStreak = 1;
    }
  }
  longestStreak = Math.max(longestStreak, tempStreak);

  // Calculate current streak: count consecutive days from today (or yesterday) backwards
  let currentStreak = 0;
  let checkDate = today;

  // If today is not applied yet, check from yesterday
  if (!appliedDates.includes(today)) {
    checkDate = addDays(today, -1);
  }

  // Count backwards from checkDate
  for (let i = 0; i < appliedDates.length; i++) {
    if (appliedDates[i] === checkDate) {
      currentStreak++;
      checkDate = addDays(checkDate, -1);
    } else if (appliedDates[i] < checkDate) {
      break;
    }
    // If appliedDates[i] > checkDate, skip (this handles today not being applied)
  }

  return {
    currentStreak,
    longestStreak: Math.max(longestStreak, currentStreak),
  };
}

/**
 * Check if today's streak is still active (yesterday was applied).
 */
export function isStreakActive(sessions: TreatmentSession[]): boolean {
  const yesterday = addDays(todayISO(), -1);
  return sessions.some(
    (s) =>
      s.date === yesterday &&
      (s.status === "applied" || s.appliedAt !== null)
  );
}