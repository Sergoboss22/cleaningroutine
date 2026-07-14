/**
 * Schedule generator.
 *
 * Rules progression:
 *   every_other_day   → 2 times/week (days 1,4)
 *   every_two_days    → 3 times/week (days 1,3,5)
 *   every_three_days  → 4 times/week (days 1,2,4,5 or 1,2,4,6 etc)
 *   every_four_days   → 5 times/week
 *   every_five_days   → 6 times/week
 *   daily             → every day
 *
 * The schedule maps selected weekdays onto the progression rules.
 * Each "application day" is mapped to a specific day of the week
 * based on the user's selected start days.
 */
import type {
  ScheduleDayEntry,
  ScheduleRule,
  WeekDayNumber,
} from "@/shared/types";
import { addDays, diffDays, toISODate, fromISODate } from "@/shared/lib/date";

// The progression: which days of the selected week days to use for each rule
const RULE_DAY_MAP: Record<ScheduleRule, number[]> = {
  every_other_day: [1, 4], // 2 раза в неделю
  every_two_days: [1, 3, 5], // 3 раза в неделю
  every_three_days: [1, 2, 4, 5], // 4 раза в неделю
  every_four_days: [1, 2, 3, 5, 6], // 5 раз в неделю
  every_five_days: [1, 2, 3, 4, 5, 6], // 6 раз в неделю
  daily: [1, 2, 3, 4, 5, 6, 7], // каждый день
};

/** How many days each rule lasts before transitioning to the next */
const RULE_DURATION_DAYS = 7; // each rule lasts one week

/** The ordered progression of rules */
const RULE_PROGRESSION: ScheduleRule[] = [
  "every_other_day",
  "every_two_days",
  "every_three_days",
  "every_four_days",
  "every_five_days",
  "daily",
];

/**
 * Get the rule for a given day number (1-based from course start).
 */
export function getRuleForDay(dayNumber: number): ScheduleRule {
  // Each rule lasts RULE_DURATION_DAYS days
  const weekIndex = Math.floor((dayNumber - 1) / RULE_DURATION_DAYS);
  if (weekIndex >= RULE_PROGRESSION.length) {
    return "daily"; // stays at daily after progression ends
  }
  return RULE_PROGRESSION[weekIndex];
}

/**
 * Given selected week days (1=Mon...7=Sun), the rule, and a week offset,
 * return which dates in that ISO week should have treatments.
 */
function getTreatmentDatesForWeek(
  selectedDays: WeekDayNumber[],
  rule: ScheduleRule,
  courseStartDate: string,
  weekOffset: number
): string[] {
  // Sort selected days ascending
  const sortedDays = [...selectedDays].sort((a, b) => a - b);
  const dayIndices = RULE_DAY_MAP[rule];

  // Map day indices (1-based within sorted selected days) to actual week day numbers
  const targetWeekDays: WeekDayNumber[] = dayIndices
    .map((idx) => sortedDays[idx - 1])
    .filter((d): d is WeekDayNumber => d !== undefined);

  // Find the Monday of the target week
  const startDate = fromISODate(courseStartDate);
  const startDayOfWeek = startDate.getDay(); // 0=Sunday
  const daysFromMonday = startDayOfWeek === 0 ? 6 : startDayOfWeek - 1;
  const courseMonday = toISODate(
    new Date(
      startDate.getFullYear(),
      startDate.getMonth(),
      startDate.getDate() - daysFromMonday,
      12, 0, 0
    )
  );

  const weekMonday = addDays(courseMonday, weekOffset * 7);

  // For each target weekday, get the date in this week, filter out dates before course start
  return targetWeekDays
    .map((wd) => addDays(weekMonday, wd - 1))
    .filter((date) => date >= courseStartDate);
}

/**
 * Generate schedule entries from courseStartDate up to endDate.
 */
export function generateSchedule(
  selectedDays: WeekDayNumber[],
  courseStartDate: string,
  endDate: string
): ScheduleDayEntry[] {
  if (selectedDays.length === 0) return [];

  const entries: ScheduleDayEntry[] = [];
  const totalDays = diffDays(courseStartDate, endDate) + 1;

  let currentDayNumber = 1;

  // Process week by week
  for (let weekOffset = 0; ; weekOffset++) {
    const rule = getRuleForDay(currentDayNumber);
    const treatmentDates = getTreatmentDatesForWeek(
      selectedDays,
      rule,
      courseStartDate,
      weekOffset
    );

    for (const date of treatmentDates) {
      if (date > endDate) break;

      entries.push({
        date,
        dayNumber: currentDayNumber,
        rule,
      });
      currentDayNumber++;
    }

    // Stop if we've processed all days in the range
    if (currentDayNumber > totalDays + 7) break; // +7 as buffer

    // Check if we've passed endDate
    const lastDate = treatmentDates[treatmentDates.length - 1];
    if (lastDate && lastDate > endDate) break;
  }

  return entries;
}

/**
 * Generate schedule for a specific number of days from course start.
 */
export function generateScheduleForDays(
  selectedDays: WeekDayNumber[],
  courseStartDate: string,
  daysCount: number
): ScheduleDayEntry[] {
  const endDate = addDays(courseStartDate, daysCount - 1);
  return generateSchedule(selectedDays, courseStartDate, endDate);
}

/**
 * Get the schedule entry for today, if any.
 */
export function getTodayScheduleEntry(
  allSchedule: ScheduleDayEntry[],
  today: string
): ScheduleDayEntry | null {
  return allSchedule.find((e) => e.date === today) ?? null;
}

/**
 * Get human-readable label for a rule.
 */
export function getRuleLabel(rule: ScheduleRule): string {
  const labels: Record<ScheduleRule, string> = {
    every_other_day: "2 раза в неделю",
    every_two_days: "3 раза в неделю",
    every_three_days: "4 раза в неделю",
    every_four_days: "5 раз в неделю",
    every_five_days: "6 раз в неделю",
    daily: "Ежедневно",
  };
  return labels[rule];
}