import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTreatment } from "@/features/treatment-session/useTreatment";
import type { TreatmentSession } from "@/shared/types";
import {
  formatDateShort,
  getDayNameRu,
  getWeekDayNumber,
  todayISO,
} from "@/shared/lib/date";
import { getRuleLabel } from "@/features/schedule-generator/generator";

type Filter = "all" | "applied" | "missed" | "pending";

export default function HistoryPage() {
  const navigate = useNavigate();
  const {
    isOnboardingComplete,
    loading,
    schedule,
    todaySession,
    totalApplied,
    totalMissed,
    adherenceRate,
  } = useTreatment();

  const [filter, setFilter] = useState<Filter>("all");

  // All hooks must be called before any conditional returns
  const sessions = useMemo(() => {
    if (schedule.length === 0) return [];
    return schedule.map((entry) => {
      const isToday = entry.date === todayISO();
      const session = isToday ? todaySession : null;

      return {
        date: entry.date,
        dayNumber: entry.dayNumber,
        rule: entry.rule,
        status: session?.status ?? (entry.date < todayISO() ? "missed" : "pending"),
        appliedAt: session?.appliedAt ?? null,
        timerCompletedAt: session?.timerCompletedAt ?? null,
        moisturizerAppliedAt: session?.moisturizerAppliedAt ?? null,
      } as TreatmentSession & { rule: string };
    });
  }, [schedule, todaySession]);

  const filteredSessions = useMemo(() => {
    if (filter === "all") return sessions;
    return sessions.filter((s) => s.status === filter);
  }, [sessions, filter]);

  const today = useMemo(() => todayISO(), []);

  // Now conditional returns after all hooks
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!isOnboardingComplete) {
    navigate("/onboarding", { replace: true });
    return null;
  }

  const statusIcon = (status: string) => {
    switch (status) {
      case "applied":
        return "✅";
      case "missed":
        return "❌";
      default:
        return "⏳";
    }
  };

  const statusColor = (status: string) => {
    switch (status) {
      case "applied":
        return "text-success";
      case "missed":
        return "text-danger";
      default:
        return "text-warning";
    }
  };

  const statusBg = (status: string) => {
    switch (status) {
      case "applied":
        return "bg-success/10";
      case "missed":
        return "bg-danger/10";
      default:
        return "bg-warning/10";
    }
  };

  return (
    <div className="flex flex-col gap-5 pb-8">
      <h1 className="text-2xl font-bold text-text-primary">История</h1>

      {/* Stats summary */}
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-card border border-border rounded-2xl p-4 text-center">
          <p className="text-2xl font-bold text-text-primary">{totalApplied}</p>
          <p className="text-text-secondary text-xs">Нанесено</p>
        </div>
        <div className="bg-card border border-border rounded-2xl p-4 text-center">
          <p className="text-2xl font-bold text-text-primary">{totalMissed}</p>
          <p className="text-text-secondary text-xs">Пропущено</p>
        </div>
        <div className="bg-card border border-border rounded-2xl p-4 text-center">
          <p className="text-2xl font-bold text-accent">{adherenceRate}%</p>
          <p className="text-text-secondary text-xs">Регулярность</p>
        </div>
      </div>

      {/* Filter pills */}
      <div className="flex gap-2 overflow-x-auto hide-scrollbar">
        {([
          ["all", "Все"],
          ["applied", "Нанесено"],
          ["missed", "Пропущено"],
          ["pending", "Ожидает"],
        ] as [Filter, string][]).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setFilter(key)}
            className={`px-4 py-2 rounded-full text-sm font-medium transition-all whitespace-nowrap ${
              filter === key
                ? "bg-accent text-white"
                : "bg-card border border-border text-text-secondary active:bg-accent-light"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Sessions list */}
      <div className="flex flex-col gap-2">
        {filteredSessions.length === 0 ? (
          <div className="text-center py-10 text-text-secondary">
            <p className="text-4xl mb-3">📋</p>
            <p>Нет записей</p>
          </div>
        ) : (
          filteredSessions
            .sort((a, b) => b.date.localeCompare(a.date))
            .map((session) => {
              const isToday = session.date === today;
              const weekday = getDayNameRu(getWeekDayNumber(session.date));

              return (
                <div
                  key={session.date}
                  className={`${statusBg(session.status)} border ${
                    session.status === "applied"
                      ? "border-success/20"
                      : session.status === "missed"
                      ? "border-danger/20"
                      : "border-border"
                  } rounded-2xl p-4 flex items-center gap-4 ${
                    isToday ? "ring-2 ring-accent ring-offset-1" : ""
                  }`}
                >
                  <div className="text-2xl">{statusIcon(session.status)}</div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-text-primary truncate">
                        {formatDateShort(session.date)}
                      </p>
                      {isToday && (
                        <span className="text-xs bg-accent text-white px-2 py-0.5 rounded-full font-medium">
                          Сегодня
                        </span>
                      )}
                    </div>
                    <p className="text-text-secondary text-xs">
                      День {session.dayNumber} • {getRuleLabel(session.rule as never)} • {weekday}
                    </p>
                    {session.appliedAt && (
                      <p className={`${statusColor(session.status)} text-xs mt-0.5`}>
                        Нанесено:{" "}
                        {new Date(session.appliedAt).toLocaleTimeString(
                          "ru-RU",
                          { hour: "2-digit", minute: "2-digit" }
                        )}
                      </p>
                    )}
                    {session.moisturizerAppliedAt && (
                      <p className="text-moisturizer text-xs">
                        🧴 Крем:{" "}
                        {new Date(session.moisturizerAppliedAt).toLocaleTimeString(
                          "ru-RU",
                          { hour: "2-digit", minute: "2-digit" }
                        )}
                      </p>
                    )}
                  </div>
                  <div className={`text-lg font-bold ${statusColor(session.status)}`}>
                    {session.status === "applied"
                      ? "✓"
                      : session.status === "missed"
                      ? "✗"
                      : "·"}
                  </div>
                </div>
              );
            })
        )}
      </div>
    </div>
  );
}