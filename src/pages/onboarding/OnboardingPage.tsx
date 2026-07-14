import { useState } from "react";
import { useNavigate } from "react-router-dom";
import type { WeekDayNumber } from "@/shared/types";
import { getDayNameRu, getDayNameFullRu } from "@/shared/lib/date";
import { todayISO } from "@/shared/lib/date";
import { useTreatment } from "@/features/treatment-session/useTreatment";

const ALL_DAYS: WeekDayNumber[] = [1, 2, 3, 4, 5, 6, 7];

type Step = "welcome" | "days" | "date" | "treatment" | "time" | "finish";

export default function OnboardingPage() {
  const navigate = useNavigate();
  const { isOnboardingComplete, completeOnboarding } = useTreatment();

  const [step, setStep] = useState<Step>("welcome");
  const [selectedDays, setSelectedDays] = useState<WeekDayNumber[]>([1, 4]);
  const [startDate, setStartDate] = useState(todayISO());
  const [treatmentName, setTreatmentName] = useState("");
  const [reminderHours, setReminderHours] = useState("09");
  const [reminderMinutes, setReminderMinutes] = useState("00");
  const [saving, setSaving] = useState(false);

  // Если уже заонбордин, редиректим
  if (isOnboardingComplete) {
    navigate("/today", { replace: true });
    return null;
  }

  function toggleDay(day: WeekDayNumber) {
    setSelectedDays((prev) => {
      if (prev.includes(day)) {
        if (prev.length <= 1) return prev; // минимум 1 день
        return prev.filter((d) => d !== day);
      }
      return [...prev, day].sort((a, b) => a - b) as WeekDayNumber[];
    });
  }

  async function handleFinish() {
    if (selectedDays.length === 0) return;
    if (!treatmentName.trim()) return;

    setSaving(true);
    const reminderTime = `${reminderHours}:${reminderMinutes}`;
    await completeOnboarding(startDate, selectedDays, treatmentName.trim(), reminderTime);
    setSaving(false);
    navigate("/today", { replace: true });
  }

  function renderStep() {
    switch (step) {
      case "welcome":
        return (
          <div className="flex flex-col items-center text-center px-4">
            <div className="text-6xl mb-6">💊</div>
            <h1 className="text-2xl font-bold text-text-primary mb-3">
              ClearRoutine
            </h1>
            <p className="text-text-secondary text-base leading-relaxed mb-8">
              Поможем вам пройти курс лечения и не пропустить ни одного
              нанесения.
            </p>
            <button
              onClick={() => setStep("days")}
              className="w-full bg-accent text-white font-semibold py-3.5 px-6 rounded-2xl text-lg transition-opacity active:opacity-80"
            >
              Начать
            </button>
          </div>
        );

      case "days":
        return (
          <div className="flex flex-col px-2">
            <h2 className="text-xl font-bold text-text-primary mb-2">
              Дни нанесения
            </h2>
            <p className="text-text-secondary text-sm mb-6">
              Выберите дни недели, в которые вы будете наносить препарат.
              Минимум 1 день.
            </p>
            <div className="grid grid-cols-7 gap-2 mb-6">
              {ALL_DAYS.map((day) => {
                const selected = selectedDays.includes(day);
                return (
                  <button
                    key={day}
                    onClick={() => toggleDay(day)}
                    className={`flex flex-col items-center justify-center py-3 rounded-xl text-sm font-medium transition-all ${
                      selected
                        ? "bg-accent text-white shadow-md shadow-accent/20"
                        : "bg-card border border-border text-text-primary active:bg-accent-light"
                    }`}
                  >
                    <span className="text-xs mb-0.5 opacity-70">
                      {getDayNameRu(day)}
                    </span>
                    <span className="text-lg">{day}</span>
                  </button>
                );
              })}
            </div>
            <div className="text-text-secondary text-sm mb-6 text-center">
              Выбрано: {selectedDays.map((d) => getDayNameFullRu(d)).join(", ")}
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setStep("welcome")}
                className="flex-1 bg-card border border-border text-text-primary font-semibold py-3 rounded-2xl transition-opacity active:opacity-80"
              >
                Назад
              </button>
              <button
                onClick={() => setStep("date")}
                className="flex-1 bg-accent text-white font-semibold py-3 rounded-2xl transition-opacity active:opacity-80"
              >
                Далее
              </button>
            </div>
          </div>
        );

      case "date":
        return (
          <div className="flex flex-col px-2">
            <h2 className="text-xl font-bold text-text-primary mb-2">
              Дата начала курса
            </h2>
            <p className="text-text-secondary text-sm mb-6">
              Когда вы планируете начать курс лечения?
            </p>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              min={todayISO()}
              className="w-full bg-card border border-border rounded-2xl p-4 text-text-primary text-base mb-6 focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent"
            />
            <div className="text-text-secondary text-sm mb-6 text-center">
              {startDate === todayISO()
                ? "Сегодня — отличный день для начала!"
                : `Начало: ${startDate}`}
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setStep("days")}
                className="flex-1 bg-card border border-border text-text-primary font-semibold py-3 rounded-2xl transition-opacity active:opacity-80"
              >
                Назад
              </button>
              <button
                onClick={() => setStep("treatment")}
                className="flex-1 bg-accent text-white font-semibold py-3 rounded-2xl transition-opacity active:opacity-80"
              >
                Далее
              </button>
            </div>
          </div>
        );

      case "treatment":
        return (
          <div className="flex flex-col px-2">
            <h2 className="text-xl font-bold text-text-primary mb-2">
              Название препарата
            </h2>
            <p className="text-text-secondary text-sm mb-6">
              Введите название препарата, который вы используете.
            </p>
            <input
              type="text"
              value={treatmentName}
              onChange={(e) => setTreatmentName(e.target.value)}
              placeholder="Например: Скинорен гель"
              className="w-full bg-card border border-border rounded-2xl p-4 text-text-primary text-base mb-6 focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent placeholder:text-text-secondary/50"
              autoFocus
            />
            <div className="flex gap-3">
              <button
                onClick={() => setStep("date")}
                className="flex-1 bg-card border border-border text-text-primary font-semibold py-3 rounded-2xl transition-opacity active:opacity-80"
              >
                Назад
              </button>
              <button
                onClick={() => setStep("time")}
                disabled={!treatmentName.trim()}
                className="flex-1 bg-accent text-white font-semibold py-3 rounded-2xl transition-opacity active:opacity-80 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Далее
              </button>
            </div>
          </div>
        );

      case "time":
        return (
          <div className="flex flex-col px-2">
            <h2 className="text-xl font-bold text-text-primary mb-2">
              Время напоминания
            </h2>
            <p className="text-text-secondary text-sm mb-6">
              В какое время вам удобно получать напоминание о нанесении
              препарата?
            </p>
            <div className="flex items-center justify-center gap-2 mb-8">
              <select
                value={reminderHours}
                onChange={(e) => setReminderHours(e.target.value)}
                className="bg-card border border-border rounded-2xl p-4 text-text-primary text-2xl font-bold text-center focus:outline-none focus:ring-2 focus:ring-accent"
              >
                {Array.from({ length: 24 }, (_, i) => (
                  <option key={i} value={String(i).padStart(2, "0")}>
                    {String(i).padStart(2, "0")}
                  </option>
                ))}
              </select>
              <span className="text-2xl font-bold text-text-secondary">:</span>
              <select
                value={reminderMinutes}
                onChange={(e) => setReminderMinutes(e.target.value)}
                className="bg-card border border-border rounded-2xl p-4 text-text-primary text-2xl font-bold text-center focus:outline-none focus:ring-2 focus:ring-accent"
              >
                {["00", "15", "30", "45"].map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setStep("treatment")}
                className="flex-1 bg-card border border-border text-text-primary font-semibold py-3 rounded-2xl transition-opacity active:opacity-80"
              >
                Назад
              </button>
              <button
                onClick={() => setStep("finish")}
                className="flex-1 bg-accent text-white font-semibold py-3 rounded-2xl transition-opacity active:opacity-80"
              >
                Далее
              </button>
            </div>
          </div>
        );

      case "finish":
        return (
          <div className="flex flex-col items-center text-center px-4">
            <div className="text-5xl mb-6">✅</div>
            <h2 className="text-xl font-bold text-text-primary mb-3">
              Всё готово!
            </h2>
            <p className="text-text-secondary text-sm mb-2">
              Препарат: <strong className="text-text-primary">{treatmentName}</strong>
            </p>
            <p className="text-text-secondary text-sm mb-2">
              Дни:{" "}
              <strong className="text-text-primary">
                {selectedDays.map((d) => getDayNameRu(d)).join(", ")}
              </strong>
            </p>
            <p className="text-text-secondary text-sm mb-6">
              Начало: <strong className="text-text-primary">{startDate}</strong>, в{" "}
              <strong className="text-text-primary">
                {reminderHours}:{reminderMinutes}
              </strong>
            </p>
            <button
              onClick={handleFinish}
              disabled={saving}
              className="w-full bg-accent text-white font-semibold py-3.5 px-6 rounded-2xl text-lg transition-opacity active:opacity-80 disabled:opacity-60"
            >
              {saving ? "Создаю курс..." : "Начать курс!"}
            </button>
          </div>
        );
    }
  }

  // Progress dots
  const steps: Step[] = ["welcome", "days", "date", "treatment", "time", "finish"];
  const currentIndex = steps.indexOf(step);

  return (
    <div className="min-h-screen bg-surface flex flex-col">
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-sm">{renderStep()}</div>
      </div>

      {/* Progress indicator */}
      <div className="flex justify-center gap-1.5 pb-8 pt-4">
        {steps.map((s, i) => (
          <div
            key={s}
            className={`w-2 h-2 rounded-full transition-all duration-300 ${
              i === currentIndex
                ? "bg-accent w-6"
                : i < currentIndex
                ? "bg-accent/40"
                : "bg-border"
            }`}
          />
        ))}
      </div>
    </div>
  );
}