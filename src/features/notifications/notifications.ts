/**
 * Web Notification API wrapper for ClearRoutine.
 * Handles permission requests, scheduling, and dispatching.
 */
import { addLog } from "@/shared/api/db";

const NOTIFICATION_CHANNEL = "cleaningroutine-reminders";

/**
 * Check if browser supports notifications.
 */
export function supportsNotifications(): boolean {
  return "Notification" in window;
}

/**
 * Check if service worker is supported (needed for persistent notifications).
 */
export function supportsServiceWorker(): boolean {
  return "serviceWorker" in navigator;
}

/**
 * Request notification permission from the user.
 */
export async function requestPermission(): Promise<NotificationPermission> {
  if (!supportsNotifications()) {
    addLog("warn", "Notifications not supported in this browser");
    return "denied";
  }

  const permission = await Notification.requestPermission();
  addLog("info", `Notification permission: ${permission}`);
  return permission;
}

/**
 * Check current permission status.
 */
export function getPermissionStatus(): NotificationPermission {
  if (!supportsNotifications()) return "denied";
  return Notification.permission;
}

/**
 * Send a notification immediately.
 */
export function sendNotification(
  title: string,
  options?: NotificationOptions
): void {
  if (!supportsNotifications()) return;
  if (Notification.permission !== "granted") return;

  try {
    if (navigator.serviceWorker?.controller) {
      // Send via service worker for persistence
      navigator.serviceWorker.controller.postMessage({
        type: "SHOW_NOTIFICATION",
        title,
        options: {
          icon: "/favicon.svg",
          badge: "/favicon.svg",
          tag: NOTIFICATION_CHANNEL,
          ...options,
        },
      });
    } else {
      // Fallback: direct notification
      new Notification(title, {
        icon: "/favicon.svg",
        badge: "/favicon.svg",
        tag: NOTIFICATION_CHANNEL,
        ...options,
      });
    }
    addLog("info", `Notification sent: ${title}`);
  } catch (error) {
    addLog("error", "Failed to send notification", {
      error: String(error),
      title,
    });
  }
}

/**
 * Schedule a notification for a specific time.
 * Uses setTimeout — not persistent across browser restarts,
 * but works well for PWA in active use.
 */
let reminderTimeoutId: ReturnType<typeof setTimeout> | null = null;
let moisturizerTimeoutId: ReturnType<typeof setTimeout> | null = null;

export function scheduleReminder(
  reminderTime: string, // HH:mm
  onTrigger: () => void
): void {
  clearReminder();

  const now = new Date();
  const [hours, minutes] = reminderTime.split(":").map(Number);
  const target = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    hours,
    minutes,
    0
  );

  // If the time has passed today, skip — it will be rescheduled tomorrow
  let delay = target.getTime() - now.getTime();
  if (delay < 0) {
    // Schedule for tomorrow
    delay += 24 * 60 * 60 * 1000;
  }

  addLog("info", `Scheduling reminder in ${Math.round(delay / 1000 / 60)} minutes`);

  reminderTimeoutId = setTimeout(() => {
    onTrigger();
    // Reschedule for next day
    scheduleReminder(reminderTime, onTrigger);
  }, delay);
}

export function clearReminder(): void {
  if (reminderTimeoutId) {
    clearTimeout(reminderTimeoutId);
    reminderTimeoutId = null;
  }
}

export function scheduleMoisturizerReminder(
  delayMinutes: number,
  onTrigger: () => void
): void {
  clearMoisturizerReminder();

  addLog("info", `Scheduling moisturizer reminder in ${delayMinutes} minutes`);

  moisturizerTimeoutId = setTimeout(() => {
    onTrigger();
    moisturizerTimeoutId = null;
  }, delayMinutes * 60 * 1000);
}

export function clearMoisturizerReminder(): void {
  if (moisturizerTimeoutId) {
    clearTimeout(moisturizerTimeoutId);
    moisturizerTimeoutId = null;
  }
}

export function clearAllReminders(): void {
  clearReminder();
  clearMoisturizerReminder();
}

/**
 * Check if today's reminder should fire (called on app load).
 */
export function checkMissedReminder(
  reminderTime: string
): boolean {
  const now = new Date();
  const [hours, minutes] = reminderTime.split(":").map(Number);
  const reminderDate = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    hours,
    minutes,
    0
  );
  return now > reminderDate;
}