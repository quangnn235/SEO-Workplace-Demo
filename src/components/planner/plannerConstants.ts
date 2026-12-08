import { IssueSeverity, TaskCategory, TaskPriority, TaskStatus } from '../../types/seo';

export const TASK_STATUSES: TaskStatus[] = [
  'Backlog',
  'To Do',
  'In Progress',
  'Done',
  'Cancelled',
];

export const TASK_PRIORITIES: TaskPriority[] = [
  'Critical',
  'High',
  'Medium',
  'Low',
];

export const TASK_CATEGORIES: TaskCategory[] = [
  'Technical',
  'Content',
  'Keywords',
  'Off-page',
];

export const PRIORITY_WEIGHT: Record<TaskPriority, number> = {
  Critical: 4,
  High: 3,
  Medium: 2,
  Low: 1,
};

export function taskStatusTone(
  status: TaskStatus
): 'success' | 'warning' | 'danger' | 'info' | 'neutral' {
  switch (status) {
    case 'Done':
      return 'success';
    case 'In Progress':
      return 'warning';
    case 'To Do':
      return 'info';
    case 'Cancelled':
      return 'danger';
    case 'Backlog':
    default:
      return 'neutral';
  }
}

export function priorityTextClass(priority: TaskPriority): string {
  switch (priority) {
    case 'Critical':
      return 'text-red-600 dark:text-red-400 font-semibold';
    case 'High':
      return 'text-orange-600 dark:text-orange-400 font-semibold';
    case 'Medium':
      return 'text-amber-600 dark:text-amber-400 font-medium';
    case 'Low':
    default:
      return 'text-slate-500 dark:text-slate-400 font-medium';
  }
}

export function severityToTaskPriority(severity: IssueSeverity): TaskPriority {
  if (severity === 'Critical') return 'Critical';
  if (severity === 'High') return 'High';
  if (severity === 'Medium') return 'Medium';
  return 'Low';
}

export function isTaskOverdue(dueDate: string, status: TaskStatus, todayIso = '2026-12-07'): boolean {
  if (!dueDate || status === 'Done' || status === 'Cancelled') return false;
  return dueDate < todayIso;
}
