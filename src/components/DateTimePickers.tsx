"use client";

import { useEffect, useId, useRef, useState, type RefObject } from "react";
import { Calendar, ChevronLeft, ChevronRight, Clock } from "lucide-react";

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

export const TIME_SLOTS = Array.from({ length: 48 }, (_, index) => {
  const hours = Math.floor(index / 2);
  const minutes = index % 2 === 0 ? "00" : "30";
  return `${String(hours).padStart(2, "0")}:${minutes}`;
});

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function toDateValue(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function parseDateValue(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }
  return date;
}

export function formatDateLabel(value: string) {
  const date = parseDateValue(value);
  if (!date) return "";
  return date.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatTimeLabel(value: string) {
  const match = /^(\d{2}):(\d{2})$/.exec(value);
  if (!match) return "";
  const hours = Number(match[1]);
  const minutes = match[2];
  const period = hours >= 12 ? "PM" : "AM";
  const hour12 = hours % 12 || 12;
  return `${hour12}:${minutes} ${period}`;
}

export function isPastDateTime(dateValue: string, timeValue: string) {
  const date = parseDateValue(dateValue);
  const match = /^(\d{2}):(\d{2})$/.exec(timeValue);
  if (!date || !match) return false;
  const slot = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
    Number(match[1]),
    Number(match[2]),
  );
  return slot.getTime() <= Date.now();
}

type PickerProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
};

function useDismissOnOutsideClick(
  ref: RefObject<HTMLDivElement | null>,
  isOpen: boolean,
  onClose: () => void,
) {
  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) {
        onClose();
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose, ref]);
}

export function DatePicker({ label, value, onChange }: PickerProps) {
  const today = startOfDay(new Date());
  const selected = parseDateValue(value);
  const [isOpen, setIsOpen] = useState(false);
  const [view, setView] = useState(() => ({
    year: (selected ?? today).getFullYear(),
    month: (selected ?? today).getMonth(),
  }));
  const containerRef = useRef<HTMLDivElement>(null);
  const listId = useId();
  const close = () => setIsOpen(false);
  useDismissOnOutsideClick(containerRef, isOpen, close);

  const firstOfMonth = new Date(view.year, view.month, 1);
  const startOffset = firstOfMonth.getDay();
  const daysInMonth = new Date(view.year, view.month + 1, 0).getDate();
  const cells = [
    ...Array.from({ length: startOffset }, () => null),
    ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
  ];
  const canGoBack =
    view.year > today.getFullYear() ||
    (view.year === today.getFullYear() && view.month > today.getMonth());

  const shiftMonth = (delta: number) => {
    const next = new Date(view.year, view.month + delta, 1);
    setView({ year: next.getFullYear(), month: next.getMonth() });
  };

  return (
    <div ref={containerRef} className="relative w-full">
      <label className="block text-sm font-medium text-gray-700 mb-2">
        {label}
      </label>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-controls={listId}
        onClick={() => {
          if (selected) {
            setView({
              year: selected.getFullYear(),
              month: selected.getMonth(),
            });
          }
          setIsOpen((open) => !open);
        }}
        className="flex w-full items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-3 text-left transition-colors hover:border-blue-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
      >
        <Calendar className="h-4 w-4 shrink-0 text-blue-600" />
        <span className={value ? "text-gray-900" : "text-gray-400"}>
          {value ? formatDateLabel(value) : "Select date"}
        </span>
      </button>

      {isOpen && (
        <div
          id={listId}
          role="dialog"
          aria-label={label}
          className="absolute left-0 z-30 mt-2 w-[min(100%,18.5rem)] rounded-xl border border-gray-200 bg-white p-3 shadow-xl"
        >
          <div className="mb-3 flex items-center justify-between">
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              disabled={!canGoBack}
              aria-label="Previous month"
              className="rounded-lg p-1.5 text-gray-600 hover:bg-gray-100 disabled:cursor-not-allowed disabled:text-gray-300"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <p className="text-sm font-semibold text-gray-900">
              {firstOfMonth.toLocaleDateString("en-IN", {
                month: "long",
                year: "numeric",
              })}
            </p>
            <button
              type="button"
              onClick={() => shiftMonth(1)}
              aria-label="Next month"
              className="rounded-lg p-1.5 text-gray-600 hover:bg-gray-100"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-xs font-semibold text-gray-500">
            {WEEKDAYS.map((day) => (
              <span key={day} className="py-1">
                {day}
              </span>
            ))}
          </div>

          <div className="mt-1 grid grid-cols-7 gap-1">
            {cells.map((day, index) => {
              if (!day) return <span key={`empty-${index}`} />;
              const cellDate = new Date(view.year, view.month, day);
              const cellValue = toDateValue(cellDate);
              const isDisabled = cellDate < today;
              const isSelected = value === cellValue;
              const isToday = cellValue === toDateValue(today);

              return (
                <button
                  key={cellValue}
                  type="button"
                  disabled={isDisabled}
                  onClick={() => {
                    onChange(cellValue);
                    setIsOpen(false);
                  }}
                  className={`h-9 rounded-lg text-sm font-medium transition-colors ${
                    isSelected
                      ? "bg-blue-600 text-white"
                      : isToday
                        ? "bg-blue-50 text-blue-700 hover:bg-blue-100"
                        : "text-gray-800 hover:bg-gray-100"
                  } disabled:cursor-not-allowed disabled:text-gray-300 disabled:hover:bg-transparent`}
                >
                  {day}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

type TimePickerProps = PickerProps & {
  date?: string;
};

export function TimePicker({ label, value, onChange, date }: TimePickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const listId = useId();
  const close = () => setIsOpen(false);
  useDismissOnOutsideClick(containerRef, isOpen, close);

  useEffect(() => {
    if (!isOpen) return;
    const selected = listRef.current?.querySelector("[data-selected='true']");
    selected?.scrollIntoView({ block: "center" });
  }, [isOpen]);

  return (
    <div ref={containerRef} className="relative w-full">
      <label className="block text-sm font-medium text-gray-700 mb-2">
        {label}
      </label>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={listId}
        onClick={() => setIsOpen((open) => !open)}
        className="flex w-full items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-3 text-left transition-colors hover:border-blue-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
      >
        <Clock className="h-4 w-4 shrink-0 text-blue-600" />
        <span className={value ? "text-gray-900" : "text-gray-400"}>
          {value ? formatTimeLabel(value) : "Select time"}
        </span>
      </button>

      {isOpen && (
        <div
          id={listId}
          ref={listRef}
          role="listbox"
          aria-label={label}
          className="absolute left-0 z-30 mt-2 max-h-64 w-full overflow-y-auto rounded-xl border border-gray-200 bg-white py-1 shadow-xl"
        >
          {TIME_SLOTS.map((slot) => {
            const disabled = Boolean(date) && isPastDateTime(date ?? "", slot);
            const isSelected = value === slot;
            return (
              <button
                key={slot}
                type="button"
                role="option"
                aria-selected={isSelected}
                data-selected={isSelected}
                disabled={disabled}
                onClick={() => {
                  onChange(slot);
                  setIsOpen(false);
                }}
                className={`flex w-full items-center px-4 py-2 text-left text-sm ${
                  isSelected
                    ? "bg-blue-600 font-semibold text-white"
                    : "text-gray-800 hover:bg-blue-50"
                } disabled:cursor-not-allowed disabled:text-gray-300 disabled:hover:bg-transparent`}
              >
                {formatTimeLabel(slot)}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
