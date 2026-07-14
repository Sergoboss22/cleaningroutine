import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTreatment } from "@/features/treatment-session/useTreatment";
import { getDayNameFullRu } from "@/shared/lib/date";

export default function SettingsPage() {
  const navigate = useNavigate();
  const {
    profile,
    isOnboardingComplete,
    loading,
    streak,
    longestStreak,
    totalApplied,
    adherenceRate,
    notificationsEnabled,
    notificationPermission,
    toggleNotifications,
    resetAll,
  } = useTreatment();

  const [showResetConfirm, setShowResetConfirm] = useState(false);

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

  async function handleReset() {
    await resetAll();
    navigate("/onboarding", { replace: true });
  }

  return (
    <div className="flex flex-col gap-6 pb-8">
      <h1 className="text-2xl font-bold text-text-primary">Настройки</h1>

      {/* Profile info */}
      <div className="bg-card border border-border rounded-2xl p-5">
        <h2 className="text-sm font-semibold text-text-secondary uppercase tracking-wide mb-3">
          Курс лечения
        </h2>
        <div className="flex flex-col gap-2">
          <div className="flex justify-between">
            <span className="text-text-secondary">Препарат</span>
            <span className="text-text-primary font-medium">
              {profile?.treatmentName || "—"}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-text-secondary">Дни нанесения</span>
            <span className="text-text-primary font-medium">
              {profile?.selectedDays
                .map((d) => getDayNameFullRu(d))
                .join(", ") || "—"}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-text-secondary">Начало курса</span>
            <span className="text-text-primary font-medium">
              {profile?.courseStartDate || "—"}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-text-secondary">Время напоминания</span>
            <span className="text-text-primary font-medium">
              {profile?.reminderTime || "—"}
            </span>
          </div>
        </div>
      </div>

      {/* Statistics */}
      <div className="bg-card border border-border rounded-2xl p-5">
        <h2 className="text-sm font-semibold text-text-secondary uppercase tracking-wide mb-3">
          Статистика
        </h2>
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-surface rounded-xl p-3 text-center">
            <p className="text-2xl font-bold text-accent">{streak}</p>
            <p className="text-text-secondary text-xs">Текущая серия, дн.</p>
          </div>
          <div className="bg-surface rounded-xl p-3 text-center">
            <p className="text-2xl font-bold text-text-primary">{longestStreak}</p>
            <p className="text-text-secondary text-xs">Рекорд, дн.</p>
          </div>
          <div className="bg-surface rounded-xl p-3 text-center">
            <p className="text-2xl font-bold text-success">{totalApplied}</p>
            <p className="text-text-secondary text-xs">Нанесено</p>
          </div>
          <div className="bg-surface rounded-xl p-3 text-center">
            <p className="text-2xl font-bold text-text-primary">{adherenceRate}%</p>
            <p className="text-text-secondary text-xs">Регулярность</p>
          </div>
        </div>
      </div>

      {/* Notifications */}
      <div className="bg-card border border-border rounded-2xl p-5">
        <h2 className="text-sm font-semibold text-text-secondary uppercase tracking-wide mb-3">
          Уведомления
        </h2>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-text-primary font-medium">Напоминания</p>
            <p className="text-text-secondary text-xs mt-0.5">
              {notificationPermission === "denied"
                ? "Разрешите уведомления в настройках браузера"
                : notificationsEnabled
                ? "Уведомления включены"
                : "Уведомления выключены"}
            </p>
            {notificationPermission === "denied" && (
              <p className="text-danger text-xs mt-1">
                Уведомления заблокированы. Разрешите их в настройках браузера/Safari.
              </p>
            )}
          </div>
          <button
            onClick={toggleNotifications}
            disabled={notificationPermission === "denied"}
            className={`relative w-12 h-7 rounded-full transition-all ${
              notificationsEnabled ? "bg-accent" : "bg-border"
            } disabled:opacity-40`}
          >
            <div
              className={`absolute top-0.5 w-6 h-6 bg-white rounded-full shadow transition-all ${
                notificationsEnabled ? "left-[calc(100%-1.625rem)]" : "left-0.5"
              }`}
            />
          </button>
        </div>
      </div>

      {/* Danger zone */}
      <div className="bg-card border border-danger/20 rounded-2xl p-5">
        <h2 className="text-sm font-semibold text-danger uppercase tracking-wide mb-3">
          Опасная зона
        </h2>
        {!showResetConfirm ? (
          <button
            onClick={() => setShowResetConfirm(true)}
            className="w-full bg-danger/10 text-danger font-semibold py-3 rounded-2xl transition-opacity active:opacity-80"
          >
            Сбросить все данные
          </button>
        ) : (
          <div className="flex flex-col gap-3">
            <p className="text-text-primary text-sm text-center">
              Вы уверены? Все данные будут удалены безвозвратно.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowResetConfirm(false)}
                className="flex-1 bg-card border border-border text-text-primary font-semibold py-3 rounded-2xl transition-opacity active:opacity-80"
              >
                Отмена
              </button>
              <button
                onClick={handleReset}
                className="flex-1 bg-danger text-white font-semibold py-3 rounded-2xl transition-opacity active:opacity-80"
              >
                Удалить всё
              </button>
            </div>
          </div>
        )}
      </div>

      {/* App info */}
      <div className="text-center">
        <p className="text-text-secondary text-xs">ClearRoutine v1.0.0</p>
        <p className="text-text-secondary text-xs mt-1">
          Полностью офлайн • Ваши данные на устройстве
        </p>
      </div>
    </div>
  );
}