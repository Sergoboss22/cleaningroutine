/**
 * Central hook for treatment session management.
 * Orchestrates: profile, schedule, sessions, streak, notifications, statistics.
 */
import { useState, useEffect, useCallback } from "react";
import type {
  UserProfile,
  TreatmentSession,
  ScheduleDayEntry,
  WeekDayNumber,
} from "@/shared/types";
import {
  getProfile,
  saveProfile,
  getAllSessions,
  getSessionByDate,
  saveSession,
  getAllSchedule,
  saveScheduleEntries,
  clearSchedule,
  resetAllData,
  addLog,
} from "@/shared/api/db";
import { todayISO, nearestTreatmentDay } from "@/shared/lib/date";
import { generateId } from "@/shared/lib/id";
import {
  generateScheduleForDays,
  getTodayScheduleEntry,
  getRuleLabel,
} from "@/features/schedule-generator/generator";
import {
  sendNotification,
  scheduleReminder,
  clearReminder,
  scheduleMoisturizerReminder,
  clearMoisturizerReminder,
  clearAllReminders,
  requestPermission,
  getPermissionStatus,
} from "@/features/notifications/notifications";
import { calculateStreak } from "@/features/streak/streak";

export interface TreatmentState {
  // Profile
  profile: UserProfile | null;
  isOnboardingComplete: boolean;

  // Today
  todayEntry: ScheduleDayEntry | null;
  todaySession: TreatmentSession | null;
  isTreatmentDay: boolean;

  // Timer
  timerRunning: boolean;
  timerSecondsLeft: number;
  timerTotalSeconds: number;
  moisturizerReminderActive: boolean;

  // Schedule
  schedule: ScheduleDayEntry[];
  currentRule: string | null;

  // Statistics
  streak: number;
  longestStreak: number;
  totalApplied: number;
  totalMissed: number;
  adherenceRate: number;

  // Notifications
  notificationsEnabled: boolean;
  notificationPermission: NotificationPermission;

  // Loading
  loading: boolean;
}

export interface TreatmentActions {
  // Onboarding
  completeOnboarding: (
    courseStartDate: string,
    selectedDays: WeekDayNumber[],
    treatmentName: string,
    reminderTime: string
  ) => Promise<void>;

  // Treatment
  markAsApplied: () => Promise<void>;
  startTimer: () => void;
  cancelTimer: () => void;
  onTimerComplete: () => Promise<void>;
  onMoisturizerApplied: () => Promise<void>;
  dismissMoisturizerReminder: () => void;

  // Notifications
  requestNotificationPermission: () => Promise<void>;
  toggleNotifications: () => Promise<void>;

  // Data
  refreshData: () => Promise<void>;
  resetAll: () => Promise<void>;
}

type UseTreatmentReturn = TreatmentState & TreatmentActions;

const TIMER_SECONDS = 20 * 60; // 20 minutes

export function useTreatment(): UseTreatmentReturn {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [sessions, setSessions] = useState<TreatmentSession[]>([]);
  const [schedule, setSchedule] = useState<ScheduleDayEntry[]>([]);
  const [loading, setLoading] = useState(true);

  // Timer state
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerSecondsLeft, setTimerSecondsLeft] = useState(TIMER_SECONDS);
  const [moisturizerReminderActive, setMoisturizerReminderActive] =
    useState(false);
  const [timerIntervalId, setTimerIntervalId] =
    useState<ReturnType<typeof setInterval> | null>(null);

  // Load initial data
  useEffect(() => {
    loadAllData();
    return () => {
      clearAllReminders();
      if (timerIntervalId) clearInterval(timerIntervalId);
    };
  }, []);

  // Schedule reminder when profile changes
  useEffect(() => {
    if (profile?.notificationsEnabled && profile?.reminderTime) {
      scheduleReminder(profile.reminderTime, () => {
        sendNotification("💊 Время нанести препарат!", {
          body: `Не забудьте нанести ${profile.treatmentName || "препарат"} сегодня.`,
        });
      });
    }
    return () => clearReminder();
  }, [profile?.notificationsEnabled, profile?.reminderTime]);

  const loadAllData = useCallback(async () => {
    try {
      setLoading(true);
      const [p, allSessions, allSchedule] = await Promise.all([
        getProfile(),
        getAllSessions(),
        getAllSchedule(),
      ]);

      setProfile(p);
      setSessions(allSessions);
      setSchedule(allSchedule);

      if (p?.notificationsEnabled) {
        scheduleReminder(p.reminderTime, () => {
          sendNotification("💊 Время нанести препарат!", {
            body: `Не забудьте нанести ${p.treatmentName || "препарат"} сегодня.`,
          });
        });
      }
    } catch (error) {
      addLog("error", "Failed to load data", { error: String(error) });
    } finally {
      setLoading(false);
    }
  }, []);

  // ---- Computed values ----
  const today = todayISO();
  const todayEntry = getTodayScheduleEntry(schedule, today);
  const todaySession = sessions.find((s) => s.date === today) ?? null;
  const isTreatmentDay = todayEntry !== null;

  const streakData = calculateStreak(sessions);
  const totalApplied = sessions.filter(
    (s) => s.status === "applied" || s.appliedAt
  ).length;
  const totalSessions = sessions.length;
  const totalMissed = sessions.filter((s) => s.status === "missed").length;
  const adherenceRate =
    totalSessions > 0 ? Math.round((totalApplied / totalSessions) * 100) : 0;

  const notificationsEnabled = profile?.notificationsEnabled ?? false;
  const notificationPermission = getPermissionStatus();

  // ---- Actions ----

  const completeOnboarding = useCallback(
    async (
      courseStartDate: string,
      selectedDays: WeekDayNumber[],
      treatmentName: string,
      reminderTime: string
    ) => {
      // Auto-adjust start date to the nearest selected day
      const adjustedStartDate = nearestTreatmentDay(courseStartDate, selectedDays);

      // Request notification permission right after onboarding
      let notificationsEnabled = false;
      try {
        const permission = await requestPermission();
        notificationsEnabled = permission === "granted";
      } catch {
        // Permission request failed — notifications stay off
      }

      const newProfile: UserProfile = {
        onboardingCompleted: true,
        courseStartDate: adjustedStartDate,
        selectedDays,
        treatmentName,
        notificationsEnabled,
        reminderTime,
        currentStreak: 0,
        longestStreak: 0,
        lastStreakDate: null,
        version: 1,
      };

      await saveProfile(newProfile);

      // Generate schedule for 90 days
      const scheduleEntries = generateScheduleForDays(
        selectedDays,
        adjustedStartDate,
        90
      );
      await clearSchedule();
      await saveScheduleEntries(scheduleEntries);

      // Create pending sessions for all schedule entries
      const sessionEntries: TreatmentSession[] = scheduleEntries.map(
        (entry) => ({
          id: generateId(),
          date: entry.date,
          appliedAt: null,
          timerCompletedAt: null,
          moisturizerAppliedAt: null,
          status: "pending" as const,
          dayNumber: entry.dayNumber,
        })
      );
      await Promise.all(sessionEntries.map((s) => saveSession(s)));

      addLog("info", "Onboarding completed", {
        courseStartDate,
        selectedDays,
        treatmentName,
      });

      await loadAllData();
    },
    [loadAllData]
  );

  const markAsApplied = useCallback(async () => {
    const today = todayISO();

    const existing = await getSessionByDate(today);
    const session: TreatmentSession = existing
      ? { ...existing, status: "applied", appliedAt: new Date().toISOString() }
      : {
          id: generateId(),
          date: today,
          appliedAt: new Date().toISOString(),
          timerCompletedAt: null,
          moisturizerAppliedAt: null,
          status: "applied",
          dayNumber: todayEntry?.dayNumber ?? 1,
        };

    await saveSession(session);
    addLog("info", "Treatment marked as applied", { date: today });

    // Update streak in profile
    if (profile) {
      const updatedSessions = sessions.map((s) =>
        s.date === today ? session : s
      );
      const { currentStreak, longestStreak } =
        calculateStreak(updatedSessions);
      const updatedProfile = {
        ...profile,
        currentStreak,
        longestStreak: Math.max(profile.longestStreak, longestStreak),
        lastStreakDate: today,
      };
      await saveProfile(updatedProfile);
    }

    await loadAllData();
  }, [todayEntry, profile, sessions, loadAllData]);

  const startTimer = useCallback(() => {
    setTimerRunning(true);
    setTimerSecondsLeft(TIMER_SECONDS);

    const interval = setInterval(() => {
      setTimerSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    setTimerIntervalId(interval);
  }, []);

  const cancelTimer = useCallback(() => {
    setTimerRunning(false);
    setTimerSecondsLeft(TIMER_SECONDS);
    if (timerIntervalId) {
      clearInterval(timerIntervalId);
      setTimerIntervalId(null);
    }
  }, [timerIntervalId]);

  const onTimerComplete = useCallback(async () => {
    setTimerRunning(false);
    if (timerIntervalId) {
      clearInterval(timerIntervalId);
      setTimerIntervalId(null);
    }

    const today = todayISO();
    const existing = await getSessionByDate(today);
    if (existing) {
      await saveSession({
        ...existing,
        timerCompletedAt: new Date().toISOString(),
      });
    }

    // Activate moisturizer reminder
    setMoisturizerReminderActive(true);
    sendNotification("🧴 Не забудьте увлажняющий крем!", {
      body: "20 минут прошло. Нанесите увлажняющий крем.",
    });

    scheduleMoisturizerReminder(20, () => {
      sendNotification("🧴 Время увлажняющего крема!", {
        body: "Нанесите увлажняющий крем, если ещё не сделали этого.",
      });
    });

    addLog("info", "Timer completed, moisturizer reminder activated");

    await loadAllData();
  }, [timerIntervalId, loadAllData]);

  const onMoisturizerApplied = useCallback(async () => {
    setMoisturizerReminderActive(false);
    clearMoisturizerReminder();

    const today = todayISO();
    const existing = await getSessionByDate(today);
    if (existing) {
      await saveSession({
        ...existing,
        moisturizerAppliedAt: new Date().toISOString(),
      });
    }
    addLog("info", "Moisturizer applied");
    await loadAllData();
  }, [loadAllData]);

  const dismissMoisturizerReminder = useCallback(() => {
    setMoisturizerReminderActive(false);
    clearMoisturizerReminder();
  }, []);

  const requestNotificationPermission = useCallback(async () => {
    const permission = await requestPermission();
    if (profile && permission === "granted") {
      const updatedProfile = { ...profile, notificationsEnabled: true };
      await saveProfile(updatedProfile);
      await loadAllData();
    }
  }, [profile, loadAllData]);

  const toggleNotifications = useCallback(async () => {
    if (!profile) return;

    if (!profile.notificationsEnabled) {
      const permission = await requestPermission();
      if (permission !== "granted") return;
    }

    const updatedProfile = {
      ...profile,
      notificationsEnabled: !profile.notificationsEnabled,
    };
    await saveProfile(updatedProfile);

    if (!updatedProfile.notificationsEnabled) {
      clearAllReminders();
    }

    await loadAllData();
  }, [profile, loadAllData]);

  const refreshData = useCallback(async () => {
    await loadAllData();
  }, [loadAllData]);

  const resetAll = useCallback(async () => {
    clearAllReminders();
    await resetAllData();
    setProfile(null);
    setSessions([]);
    setSchedule([]);
  }, []);

  return {
    // State
    profile,
    isOnboardingComplete: profile?.onboardingCompleted ?? false,
    todayEntry,
    todaySession,
    isTreatmentDay,
    timerRunning,
    timerSecondsLeft,
    timerTotalSeconds: TIMER_SECONDS,
    moisturizerReminderActive,
    schedule,
    currentRule: todayEntry ? getRuleLabel(todayEntry.rule) : null,
    streak: streakData.currentStreak,
    longestStreak: streakData.longestStreak,
    totalApplied,
    totalMissed,
    adherenceRate,
    notificationsEnabled,
    notificationPermission,
    loading,

    // Actions
    completeOnboarding,
    markAsApplied,
    startTimer,
    cancelTimer,
    onTimerComplete,
    onMoisturizerApplied,
    dismissMoisturizerReminder,
    requestNotificationPermission,
    toggleNotifications,
    refreshData,
    resetAll,
  };
}