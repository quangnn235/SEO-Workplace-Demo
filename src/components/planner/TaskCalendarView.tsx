import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { useI18n } from '../../i18n/I18nContext';
import { Project, SeoTask } from '../../types/seo';
import { isTaskOverdue, priorityTextClass } from './plannerConstants';

interface TaskCalendarViewProps {
  tasks: SeoTask[];
  projectsById: Map<string, Project>;
  showProjectName: boolean;
  onEditTask: (task: SeoTask) => void;
  onCreateForDate: (isoDate: string) => void;
  onRescheduleTask: (taskId: string, newDueDate: string) => void;
}

const TODAY_ISO = '2026-12-07';

function formatMonthLabel(year: number, monthIdx: number, locale: 'en' | 'vi'): string {
  return new Date(year, monthIdx, 1).toLocaleDateString(locale === 'vi' ? 'vi-VN' : 'en-US', {
    month: 'long',
    year: 'numeric',
  });
}

function toIsoDate(year: number, monthIdx: number, day: number): string {
  const m = String(monthIdx + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
}

export const TaskCalendarView: React.FC<TaskCalendarViewProps> = ({
  tasks,
  projectsById,
  showProjectName,
  onEditTask,
  onCreateForDate,
  onRescheduleTask,
}) => {
  const { locale, dict, t, tEnum } = useI18n();
  const weekdays = dict.planner.calendar.weekdays;

  const [year, setYear] = useState(2026);
  const [monthIdx, setMonthIdx] = useState(11); // December 2026
  const [dragOverDate, setDragOverDate] = useState<string | null>(null);

  const cells = useMemo(() => {
    const firstDayOfMonth = new Date(year, monthIdx, 1);
    // Convert JS getDay() (Sun=0..Sat=6) to Monday-first index (Mon=0..Sun=6)
    const startOffset = (firstDayOfMonth.getDay() + 6) % 7;
    const daysInMonth = new Date(year, monthIdx + 1, 0).getDate();
    const prevMonthDays = new Date(year, monthIdx, 0).getDate();

    const list: Array<{
      iso: string;
      day: number;
      inCurrentMonth: boolean;
    }> = [];

    for (let i = startOffset - 1; i >= 0; i--) {
      const prevYear = monthIdx === 0 ? year - 1 : year;
      const prevMonth = monthIdx === 0 ? 11 : monthIdx - 1;
      const d = prevMonthDays - i;
      list.push({
        iso: toIsoDate(prevYear, prevMonth, d),
        day: d,
        inCurrentMonth: false,
      });
    }

    for (let d = 1; d <= daysInMonth; d++) {
      list.push({
        iso: toIsoDate(year, monthIdx, d),
        day: d,
        inCurrentMonth: true,
      });
    }

    const totalCells = list.length <= 35 ? 35 : 42;
    let nextDay = 1;
    while (list.length < totalCells) {
      const nextYear = monthIdx === 11 ? year + 1 : year;
      const nextMonth = monthIdx === 11 ? 0 : monthIdx + 1;
      list.push({
        iso: toIsoDate(nextYear, nextMonth, nextDay),
        day: nextDay,
        inCurrentMonth: false,
      });
      nextDay += 1;
    }

    return list;
  }, [year, monthIdx]);

  const tasksByDate = useMemo(() => {
    const map = new Map<string, SeoTask[]>();
    tasks.forEach((item) => {
      if (!item.dueDate) return;
      const existing = map.get(item.dueDate) ?? [];
      existing.push(item);
      map.set(item.dueDate, existing);
    });
    return map;
  }, [tasks]);

  const goPrevMonth = () => {
    if (monthIdx === 0) {
      setYear((y) => y - 1);
      setMonthIdx(11);
    } else {
      setMonthIdx((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (monthIdx === 11) {
      setYear((y) => y + 1);
      setMonthIdx(0);
    } else {
      setMonthIdx((m) => m + 1);
    }
  };

  const goToday = () => {
    setYear(2026);
    setMonthIdx(11);
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      {/* Calendar Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3 dark:border-slate-800">
        <div className="flex items-center gap-3">
          <h2 className="font-display text-base font-semibold capitalize text-slate-900 dark:text-slate-100">
            {formatMonthLabel(year, monthIdx, locale)}
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {t('planner.calendar.dragTip')}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={goToday}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            {t('planner.calendar.todayBtn')}
          </button>
          <button
            type="button"
            onClick={goPrevMonth}
            aria-label={t('planner.calendar.prevMonthAria')}
            className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={goNextMonth}
            aria-label={t('planner.calendar.nextMonthAria')}
            className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Weekday Row */}
      <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-900/60">
        {weekdays.map((wd) => (
          <div
            key={wd}
            className="px-2.5 py-2 text-xs font-medium text-slate-500 dark:text-slate-400"
          >
            {wd}
          </div>
        ))}
      </div>

      {/* Grid */}
      <div className="grid grid-cols-7 divide-x divide-y divide-slate-200 dark:divide-slate-800">
        {cells.map((cell) => {
          const dayTasks = tasksByDate.get(cell.iso) ?? [];
          const isToday = cell.iso === TODAY_ISO;
          const isDragOver = dragOverDate === cell.iso;

          return (
            <div
              key={cell.iso}
              onDragOver={(e) => {
                e.preventDefault();
                e.dataTransfer.dropEffect = 'move';
                if (dragOverDate !== cell.iso) setDragOverDate(cell.iso);
              }}
              onDragLeave={() => {
                if (dragOverDate === cell.iso) setDragOverDate(null);
              }}
              onDrop={(e) => {
                e.preventDefault();
                setDragOverDate(null);
                const taskId = e.dataTransfer.getData('text/plain');
                if (taskId) {
                  onRescheduleTask(taskId, cell.iso);
                }
              }}
              className={`group min-h-[120px] p-2 transition-colors ${
                isDragOver
                  ? 'bg-blue-50/70 dark:bg-blue-950/30'
                  : cell.inCurrentMonth
                  ? 'bg-white dark:bg-slate-900'
                  : 'bg-slate-50/50 dark:bg-slate-950/30'
              }`}
            >
              <div className="mb-1.5 flex items-center justify-between">
                <span
                  className={`inline-flex h-6 min-w-6 items-center justify-center rounded-md px-1 text-xs font-medium tabular-nums ${
                    isToday
                      ? 'bg-blue-600 text-white'
                      : cell.inCurrentMonth
                      ? 'text-slate-700 dark:text-slate-200'
                      : 'text-slate-400 dark:text-slate-600'
                  }`}
                >
                  {cell.day}
                </span>

                <button
                  type="button"
                  onClick={() => onCreateForDate(cell.iso)}
                  aria-label={t('planner.calendar.addOnDateAria', { date: cell.iso })}
                  className="rounded p-1 text-slate-400 opacity-0 transition-opacity group-hover:opacity-100 hover:bg-slate-100 hover:text-slate-700 focus:opacity-100 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="space-y-1">
                {dayTasks.map((task) => {
                  const project = projectsById.get(task.projectId);
                  const overdue = isTaskOverdue(task.dueDate, task.status);
                  const doneOrCancelled =
                    task.status === 'Done' || task.status === 'Cancelled';

                  return (
                    <button
                      key={task.id}
                      type="button"
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.setData('text/plain', task.id);
                        e.dataTransfer.effectAllowed = 'move';
                      }}
                      onClick={() => onEditTask(task)}
                      className={`block w-full rounded-md border px-2 py-1 text-left text-[11px] transition-colors ${
                        overdue
                          ? 'border-red-200 bg-red-50/70 hover:bg-red-100/70 dark:border-red-900/50 dark:bg-red-950/30'
                          : doneOrCancelled
                          ? 'border-slate-200 bg-slate-50 opacity-70 hover:opacity-100 dark:border-slate-800 dark:bg-slate-800/40'
                          : 'border-slate-200 bg-slate-50/80 hover:border-blue-300 hover:bg-blue-50/40 dark:border-slate-800 dark:bg-slate-800/60 dark:hover:border-blue-700'
                      }`}
                    >
                      <div
                        className={`truncate font-medium ${
                          doneOrCancelled
                            ? 'line-through text-slate-500 dark:text-slate-400'
                            : 'text-slate-800 dark:text-slate-100'
                        }`}
                      >
                        {task.title}
                      </div>
                      <div className="mt-0.5 flex items-center justify-between gap-1 text-[10px] text-slate-500 dark:text-slate-400">
                        <span className={priorityTextClass(task.priority)}>
                          {tEnum('taskPriority', task.priority)}
                        </span>
                        <span className="truncate">
                          {showProjectName && project
                            ? project.name
                            : tEnum('taskStatus', task.status)}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

