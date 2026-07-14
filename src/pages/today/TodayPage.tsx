import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useTreatment } from "@/features/treatment-session/useTreatment";
import { formatDateLong, todayISO } from "@/shared/lib/date";

function formatTimer(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export default function TodayPage() {
  const navigate = useNavigate();
  const {
    isOnboardingComplete,
    loading,
    todaySession,
    isTreatmentDay,
    timerRunning,
    timerSecondsLeft,
    timerTotalSeconds,
    moisturizerReminderActive,
    currentRule,
    streak,
    longestStreak,
    markAsApplied,
    startTimer,
    cancelTimer,
    onTimerComplete,
    onMoisturizerApplied,
    dismissMoisturizerReminder,
  } = useTreatment();

  // Auto-complete timer when it reaches 0
  useEffect(() => {
    if (timerRunning && timerSecondsLeft === 0) {
      onTimerComplete();
    }
  }, [timerRunning, timerSecondsLeft, onTimerComplete]);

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

  const isApplied = todaySession?.status === "applied" || todaySession?.appliedAt != null;
  const timerProgress = timerRunning
    ? ((timerTotalSeconds - timerSecondsLeft) / timerTotalSeconds) * 100
    : 0;

  const showApplyButton = !isApplied && !timerRunning && !moisturizerReminderActive;
  const showRestDay = !isTreatmentDay && !isApplied && !timerRunning && !moisturizerReminderActive;

  return (
    <div className="flex flex-col gap-6 pb-8">
      {/* Header */}
      <div className="text-center">
        <p className="text-text-secondary text-sm">
          {formatDateLong(todayISO())}
        </p>
        <h1 className="text-2xl font-bold text-text-primary mt-1">
          {isApplied
            ? "Сегодня нанесено ✅"
            : isTreatmentDay
              ? "День нанесения"
              : "Сегодня"}
        </h1>
        {currentRule && (
          <span className="inline-block mt-2 px-3 py-1 bg-accent-light text-accent text-xs font-medium rounded-full">
            {currentRule}
          </span>
        )}
      </div>

      {/* Streak */}
      <div className="bg-card border border-border rounded-2xl p-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-text-secondary text-xs uppercase tracking-wide mb-1">
              Текущая серия
            </p>
            <p className="text-3xl font-bold text-text-primary">
              {streak}{" "}
              <span className="text-base font-normal text-text-secondary">
                дн.
              </span>
            </p>
          </div>
          <div className="text-right">
            <p className="text-text-secondary text-xs uppercase tracking-wide mb-1">
              Рекорд
            </p>
            <p className="text-xl font-semibold text-text-secondary">
              {longestStreak} дн.
            </p>
          </div>
        </div>
        {/* Streak bar */}
        <div className="mt-3 w-full h-1.5 bg-surface rounded-full overflow-hidden">
          <div
            className="h-full bg-success rounded-full transition-all duration-500"
            style={{
              width: `${Math.min((streak / Math.max(longestStreak, 1)) * 100, 100)}%`,
            }}
          />
        </div>
      </div>

      {/* Apply button — always visible when not yet applied */}
      {showApplyButton && (
        <button
          onClick={async () => {
            await markAsApplied();
            startTimer();
          }}
          className="w-full bg-accent text-white font-bold py-5 px-6 rounded-2xl text-lg transition-all active:scale-[0.98] active:opacity-90 shadow-lg shadow-accent/20"
        >
          💊 Нанесено — запустить таймер
        </button>
      )}

      {/* Timer */}
      {timerRunning && (
        <div className="bg-card border border-border rounded-2xl p-6 flex flex-col items-center gap-4">
          <p className="text-text-secondary text-sm">Не смывайте препарат</p>
          <div
            className="relative w-40 h-40 flex items-center justify-center"
          >
            <svg className="absolute w-full h-full -rotate-90" viewBox="0 0 100 100">
              <circle
                cx="50"
                cy="50"
                r="44"
                fill="none"
                stroke="currentColor"
                strokeWidth="6"
                className="text-border"
              />
              <circle
                cx="50"
                cy="50"
                r="44"
                fill="none"
                stroke="currentColor"
                strokeWidth="6"
                strokeLinecap="round"
                className="text-accent transition-all duration-1000"
                strokeDasharray={`${2 * Math.PI * 44}`}
                strokeDashoffset={`${2 * Math.PI * 44 * (1 - timerProgress / 100)}`}
              />
            </svg>
            <span className="text-4xl font-bold text-text-primary tabular-nums">
              {formatTimer(timerSecondsLeft)}
            </span>
          </div>
          <button
            onClick={cancelTimer}
            className="text-danger font-medium text-sm active:opacity-70"
          >
            Отменить таймер
          </button>
        </div>
      )}

      {/* Moisturizer reminder */}
      {moisturizerReminderActive && (
        <div className="bg-moisturizer/10 border border-moisturizer/30 rounded-2xl p-5 flex flex-col items-center gap-3">
          <div className="text-4xl">🧴</div>
          <p className="text-text-primary font-semibold text-center">
            Нанесите увлажняющий крем
          </p>
          <p className="text-text-secondary text-sm text-center">
            20 минут прошло — самое время увлажнить кожу.
          </p>
          <div className="flex gap-3 w-full">
            <button
              onClick={onMoisturizerApplied}
              className="flex-1 bg-moisturizer text-white font-semibold py-3 rounded-2xl transition-opacity active:opacity-80"
            >
              Нанесено
            </button>
            <button
              onClick={dismissMoisturizerReminder}
              className="flex-1 bg-card border border-border text-text-secondary font-medium py-3 rounded-2xl transition-opacity active:opacity-80"
            >
              Позже
            </button>
          </div>
        </div>
      )}

      {/* Already applied today */}
      {isApplied && !timerRunning && !moisturizerReminderActive && (
        <div className="bg-success/10 border border-success/30 rounded-2xl p-5 flex flex-col items-center gap-2">
          <div className="text-4xl">✅</div>
          <p className="text-text-primary font-semibold">Готово на сегодня!</p>
          <p className="text-text-secondary text-sm">
            Препарат нанесён в{" "}
            {todaySession?.appliedAt
              ? new Date(todaySession.appliedAt).toLocaleTimeString(
                  "ru-RU",
                  { hour: "2-digit", minute: "2-digit" }
                )
              : "—"}
          </p>
          {todaySession?.timerCompletedAt && (
            <p className="text-text-secondary text-xs">
              Таймер завершён:{" "}
              {new Date(todaySession.timerCompletedAt).toLocaleTimeString(
                "ru-RU",
                { hour: "2-digit", minute: "2-digit" }
              )}
            </p>
          )}
          {todaySession?.moisturizerAppliedAt && (
            <p className="text-success text-xs font-medium">🧴 Крем нанесён</p>
          )}
        </div>
      )}

      {/* Non-treatment day — rest message */}
      {showRestDay && (
        <div className="bg-card border border-border rounded-2xl p-6 flex flex-col items-center gap-3 text-center">
          <div className="text-5xl">🌿</div>
          <p className="text-text-primary font-semibold">
            Сегодня день отдыха
          </p>
          <p className="text-text-secondary text-sm">
            Отдыхайте — кожа восстанавливается.{"\n"}Следующее нанесение согласно
            вашему графику.
          </p>
        </div>
      )}

      {/* Quick tip */}
      {isTreatmentDay && !isApplied && (
        <div className="bg-accent-light border border-accent/20 rounded-2xl p-4">
          <p className="text-accent text-sm font-medium">
            💡 Совет: наносите препарат в одно и то же время каждый день. Это
            поможет выработать привычку.
          </p>
        </div>
      )}
    </div>
  );
}