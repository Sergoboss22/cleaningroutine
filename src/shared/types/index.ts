// ============================================================
// Core domain types for ClearRoutine
// ============================================================

/** Day index: 0 = Monday, 6 = Sunday */
export type DayIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6;

/** Application day in the schedule: 1-based index */
export type ScheduleDay = 1 | 2 | 3 | 4 | 5 | 6 | 7;

/**
 * Schedule pattern:
 *   1 = Monday,    5 = Friday
 *   2 = Tuesday,   6 = Saturday
 *   3 = Wednesday, 7 = Sunday
 *   4 = Thursday
 */
export type WeekDayNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7;

/** Status of a treatment session */
export type SessionStatus = "pending" | "applied" | "missed";

/** The generation rule for the schedule */
export type ScheduleRule =
  | "every_other_day" // через день (2 раза в неделю)
  | "every_two_days" // раз в 3 дня (3 раза в неделю)
  | "every_three_days" // раз в 4 дня
  | "every_four_days" // раз в 5 дней
  | "every_five_days" // раз в 6 дней
  | "daily"; // ежедневно

/** Snapshot of a schedule day — used for the generated schedule */
export interface ScheduleDayEntry {
  /** ISO date string YYYY-MM-DD */
  date: string;
  /** Which day of the schedule this is (1-based) */
  dayNumber: number;
  /** The rule that was active when this day was generated */
  rule: ScheduleRule;
}

/** A single treatment session record */
export interface TreatmentSession {
  id: string;
  /** ISO date YYYY-MM-DD */
  date: string;
  /** Timestamp when user pressed "Applied" */
  appliedAt: string | null;
  /** Timestamp when 20-minute timer completed */
  timerCompletedAt: string | null;
  /** Timestamp when moisturizer reminder was acknowledged */
  moisturizerAppliedAt: string | null;
  status: SessionStatus;
  dayNumber: number;
}

/** User profile / settings stored locally */
export interface UserProfile {
  /** Whether onboarding is completed */
  onboardingCompleted: boolean;
  /** The date the course starts (ISO YYYY-MM-DD) */
  courseStartDate: string;
  /** Selected start days of the week (1=Monday...7=Sunday) */
  selectedDays: WeekDayNumber[];
  /** Name of the treatment/product */
  treatmentName: string;
  /** Whether notifications are enabled */
  notificationsEnabled: boolean;
  /** Time of day for reminder (HH:mm format, 24h) */
  reminderTime: string;
  /** Current streak count */
  currentStreak: number;
  /** Longest streak count */
  longestStreak: number;
  /** Last date the streak was updated */
  lastStreakDate: string | null;
  /** Application version that created/updated this profile */
  version: number;
}

/** Log entry for debugging / audit trail */
export interface LogEntry {
  id: string;
  timestamp: string;
  level: "info" | "warn" | "error";
  message: string;
  data?: Record<string, unknown>;
}

/** Aggregated statistics */
export interface Statistics {
  totalSessions: number;
  appliedSessions: number;
  missedSessions: number;
  adherenceRate: number; // 0-100
  currentStreak: number;
  longestStreak: number;
  totalDays: number;
}