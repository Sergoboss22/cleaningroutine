/**
 * IndexedDB storage layer using idb library.
 * Stores: userProfile, treatmentSessions, schedule, logs
 */
import { openDB, type IDBPDatabase } from "idb";
import type {
  UserProfile,
  TreatmentSession,
  ScheduleDayEntry,
  LogEntry,
} from "@/shared/types";

const DB_NAME = "cleaningroutine";
const DB_VERSION = 1;

let dbInstance: IDBPDatabase | null = null;

async function getDB(): Promise<IDBPDatabase> {
  if (dbInstance) return dbInstance;

  dbInstance = await openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
      // User profile store (single record)
      if (!db.objectStoreNames.contains("profile")) {
        db.createObjectStore("profile", { keyPath: "id" });
      }

      // Treatment sessions store
      if (!db.objectStoreNames.contains("sessions")) {
        const sessionsStore = db.createObjectStore("sessions", {
          keyPath: "id",
        });
        sessionsStore.createIndex("by-date", "date", { unique: false });
        sessionsStore.createIndex("by-status", "status", { unique: false });
      }

      // Schedule store
      if (!db.objectStoreNames.contains("schedule")) {
        const scheduleStore = db.createObjectStore("schedule", {
          keyPath: "date",
        });
        scheduleStore.createIndex("by-dayNumber", "dayNumber", {
          unique: false,
        });
      }

      // Logs store
      if (!db.objectStoreNames.contains("logs")) {
        const logsStore = db.createObjectStore("logs", { keyPath: "id" });
        logsStore.createIndex("by-timestamp", "timestamp", { unique: false });
      }
    },
  });

  return dbInstance;
}

// ============================================================
// Profile
// ============================================================

const PROFILE_KEY = "current";

export async function getProfile(): Promise<UserProfile | null> {
  const db = await getDB();
  const record = await db.get("profile", PROFILE_KEY);
  return record?.data ?? null;
}

export async function saveProfile(profile: UserProfile): Promise<void> {
  const db = await getDB();
  await db.put("profile", { id: PROFILE_KEY, data: profile });
}

export async function deleteProfile(): Promise<void> {
  const db = await getDB();
  await db.delete("profile", PROFILE_KEY);
}

// ============================================================
// Sessions
// ============================================================

export async function getAllSessions(): Promise<TreatmentSession[]> {
  const db = await getDB();
  return db.getAll("sessions");
}

export async function getSessionByDate(
  date: string
): Promise<TreatmentSession | null> {
  const db = await getDB();
  const index = db.transaction("sessions").store.index("by-date");
  const sessions = await index.getAll(date);
  return sessions[0] ?? null;
}

export async function getSessionsByDateRange(
  startDate: string,
  endDate: string
): Promise<TreatmentSession[]> {
  const all = await getAllSessions();
  return all.filter((s) => s.date >= startDate && s.date <= endDate);
}

export async function saveSession(session: TreatmentSession): Promise<void> {
  const db = await getDB();
  await db.put("sessions", session);
}

export async function saveSessions(
  sessions: TreatmentSession[]
): Promise<void> {
  const db = await getDB();
  const tx = db.transaction("sessions", "readwrite");
  for (const session of sessions) {
    await tx.store.put(session);
  }
  await tx.done;
}

// ============================================================
// Schedule
// ============================================================

export async function getAllSchedule(): Promise<ScheduleDayEntry[]> {
  const db = await getDB();
  return db.getAll("schedule");
}

export async function getScheduleByDate(
  date: string
): Promise<ScheduleDayEntry | null> {
  const db = await getDB();
  return db.get("schedule", date) ?? null;
}

export async function getScheduleByDateRange(
  startDate: string,
  endDate: string
): Promise<ScheduleDayEntry[]> {
  const all = await getAllSchedule();
  return all.filter((s) => s.date >= startDate && s.date <= endDate);
}

export async function saveScheduleEntries(
  entries: ScheduleDayEntry[]
): Promise<void> {
  const db = await getDB();
  const tx = db.transaction("schedule", "readwrite");
  for (const entry of entries) {
    await tx.store.put(entry);
  }
  await tx.done;
}

export async function clearSchedule(): Promise<void> {
  const db = await getDB();
  await db.clear("schedule");
}

// ============================================================
// Logs
// ============================================================

export async function addLog(
  level: LogEntry["level"],
  message: string,
  data?: Record<string, unknown>
): Promise<void> {
  const db = await getDB();
  const entry: LogEntry = {
    id: crypto.randomUUID(),
    timestamp: new Date().toISOString(),
    level,
    message,
    data,
  };
  await db.add("logs", entry);
}

export async function getLogs(limit = 100): Promise<LogEntry[]> {
  const db = await getDB();
  const all = await db.getAll("logs");
  return all
    .sort(
      (a, b) =>
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    )
    .slice(0, limit);
}

export async function clearLogs(): Promise<void> {
  const db = await getDB();
  await db.clear("logs");
}

// ============================================================
// Cleanup / reset
// ============================================================

export async function resetAllData(): Promise<void> {
  const db = await getDB();
  await db.clear("profile");
  await db.clear("sessions");
  await db.clear("schedule");
  await db.clear("logs");
}