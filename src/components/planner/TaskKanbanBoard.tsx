import React, { useState } from 'react';
import {
  AlertTriangle,
  FileText,
  GripVertical,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  ContentItem,
  Project,
  SeoTask,
  TaskPriority,
  TaskStatus,
  TechnicalIssue,
} from '../../types/seo';
import { useI18n } from '../../i18n/I18nContext';
import { StatusLabel } from '../ui/StateViews';
import {
  isTaskOverdue,
  PRIORITY_WEIGHT,
  priorityTextClass,
  TASK_PRIORITIES,
  TASK_STATUSES,
  taskStatusTone,
} from './plannerConstants';

interface TaskKanbanBoardProps {
  tasks: SeoTask[];
  projectsById: Map<string, Project>;
  contentById: Map<string, ContentItem>;
  issueById: Map<string, TechnicalIssue>;
  showProjectName: boolean;
  onEditTask: (task: SeoTask) => void;
  onDeleteTask: (task: SeoTask) => void;
  onChangeStatus: (taskId: string, status: TaskStatus) => void;
  onChangePriority: (taskId: string, priority: TaskPriority) => void;
  onCreateInStatus: (status: TaskStatus) => void;
}

export const TaskKanbanBoard: React.FC<TaskKanbanBoardProps> = ({
  tasks,
  projectsById,
  contentById,
  issueById,
  showProjectName,
  onEditTask,
  onDeleteTask,
  onChangeStatus,
  onChangePriority,
  onCreateInStatus,
}) => {
  const { t, tEnum } = useI18n();
  const [draggingTaskId, setDraggingTaskId] = useState<string | null>(null);
  const [dragOverColumn, setDragOverColumn] = useState<TaskStatus | null>(null);

  const handleDragStart = (e: React.DragEvent, taskId: string) => {
    e.dataTransfer.setData('text/plain', taskId);
    e.dataTransfer.effectAllowed = 'move';
    setDraggingTaskId(taskId);
  };

  const handleDragEnd = () => {
    setDraggingTaskId(null);
    setDragOverColumn(null);
  };

  const handleDrop = (e: React.DragEvent, targetStatus: TaskStatus) => {
    e.preventDefault();
    const taskId = e.dataTransfer.getData('text/plain') || draggingTaskId;
    setDragOverColumn(null);
    setDraggingTaskId(null);
    if (!taskId) return;
    const task = tasks.find((item) => item.id === taskId);
    if (task && task.status !== targetStatus) {
      onChangeStatus(taskId, targetStatus);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
      {TASK_STATUSES.map((colStatus) => {
        const colTasks = tasks
          .filter((item) => item.status === colStatus)
          .sort((a, b) => PRIORITY_WEIGHT[b.priority] - PRIORITY_WEIGHT[a.priority]);
        const isOver = dragOverColumn === colStatus;
        const statusLabel = tEnum('taskStatus', colStatus);

        return (
          <div
            key={colStatus}
            onDragOver={(e) => {
              e.preventDefault();
              e.dataTransfer.dropEffect = 'move';
              if (dragOverColumn !== colStatus) setDragOverColumn(colStatus);
            }}
            onDragLeave={() => {
              if (dragOverColumn === colStatus) setDragOverColumn(null);
            }}
            onDrop={(e) => handleDrop(e, colStatus)}
            className={`flex min-h-[360px] flex-col rounded-xl border p-3 transition-colors ${
              isOver
                ? 'border-blue-400 bg-blue-50/50 dark:border-blue-600 dark:bg-blue-950/25'
                : 'border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-900/50'
            }`}
          >
            <div className="mb-3 flex items-center justify-between px-1">
              <div className="flex items-center gap-2">
                <StatusLabel tone={taskStatusTone(colStatus)} label={statusLabel} />
                <span className="text-xs font-medium tabular-nums text-slate-400">
                  {colTasks.length}
                </span>
              </div>
              <button
                type="button"
                onClick={() => onCreateInStatus(colStatus)}
                aria-label={t('planner.kanban.addInStatus', { status: statusLabel })}
                className="rounded-md p-1 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="flex-1 space-y-2.5">
              {colTasks.length === 0 ? (
                <div className="flex h-28 items-center justify-center rounded-lg border border-dashed border-slate-200 px-3 text-center text-xs text-slate-400 dark:border-slate-800">
                  {t('planner.kanban.dropHere')}
                </div>
              ) : (
                colTasks.map((task) => {
                  const project = projectsById.get(task.projectId);
                  const linkedContent = task.relatedContentId
                    ? contentById.get(task.relatedContentId)
                    : undefined;
                  const linkedIssue = task.relatedIssueId
                    ? issueById.get(task.relatedIssueId)
                    : undefined;
                  const overdue = isTaskOverdue(task.dueDate, task.status);
                  const isDragging = draggingTaskId === task.id;

                  return (
                    <div
                      key={task.id}
                      draggable
                      onDragStart={(e) => handleDragStart(e, task.id)}
                      onDragEnd={handleDragEnd}
                      className={`group rounded-lg border bg-white p-3 transition-opacity dark:bg-slate-900 ${
                        isDragging
                          ? 'opacity-45 border-blue-400 dark:border-blue-500'
                          : 'border-slate-200 hover:border-slate-300 dark:border-slate-800 dark:hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-1.5">
                        <div className="flex min-w-0 items-start gap-1.5">
                          <span
                            className="mt-0.5 cursor-grab text-slate-300 hover:text-slate-500 active:cursor-grabbing dark:text-slate-600 dark:hover:text-slate-400"
                            title={t('planner.kanban.dragHandleTitle')}
                          >
                            <GripVertical className="h-3.5 w-3.5" />
                          </span>
                          <button
                            type="button"
                            onClick={() => onEditTask(task)}
                            className="text-left text-sm font-medium leading-snug text-slate-900 hover:text-blue-600 dark:text-slate-100 dark:hover:text-blue-400"
                          >
                            {task.title}
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => onDeleteTask(task)}
                          aria-label={t('planner.row.deleteTaskAria', { title: task.title })}
                          className="shrink-0 rounded p-1 text-slate-400 opacity-0 transition-opacity group-hover:opacity-100 hover:text-red-600 focus:opacity-100"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      {showProjectName && project && (
                        <div className="mt-1.5 pl-5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                          {project.name}
                        </div>
                      )}

                      {(task.relatedUrl || task.relatedKeyword) && (
                        <div className="mt-2 space-y-0.5 pl-5">
                          {task.relatedUrl && (
                            <div className="truncate font-mono text-[11px] text-blue-600 dark:text-blue-400">
                              {task.relatedUrl}
                            </div>
                          )}
                          {task.relatedKeyword && (
                            <div className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                              {t('planner.kanban.keywordBadge', { term: task.relatedKeyword })}
                            </div>
                          )}
                        </div>
                      )}

                      {(linkedIssue || linkedContent) && (
                        <div className="mt-2 space-y-1 pl-5 text-[11px] text-slate-500 dark:text-slate-400">
                          {linkedIssue && (
                            <div className="flex items-center gap-1 truncate text-amber-700 dark:text-amber-300">
                              <AlertTriangle className="h-3 w-3 shrink-0" />
                              <span className="truncate">{linkedIssue.title}</span>
                            </div>
                          )}
                          {linkedContent && (
                            <div className="flex items-center gap-1 truncate text-slate-600 dark:text-slate-300">
                              <FileText className="h-3 w-3 shrink-0" />
                              <span className="truncate">{linkedContent.title}</span>
                            </div>
                          )}
                        </div>
                      )}

                      <div className="mt-3 flex items-center justify-between gap-2 pl-5 text-xs">
                        <select
                          value={task.priority}
                          onChange={(e) =>
                            onChangePriority(task.id, e.target.value as TaskPriority)
                          }
                          aria-label={t('planner.row.changePriorityAria', { title: task.title })}
                          className={`rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[11px] dark:border-slate-700 dark:bg-slate-800 ${priorityTextClass(
                            task.priority
                          )}`}
                        >
                          {TASK_PRIORITIES.map((p) => (
                            <option key={p} value={p}>
                              {tEnum('taskPriority', p)}
                            </option>
                          ))}
                        </select>

                        <span
                          className={`tabular-nums text-[11px] ${
                            overdue
                              ? 'font-semibold text-red-600 dark:text-red-400'
                              : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {overdue
                            ? t('planner.kanban.overdueDue', { date: task.dueDate.slice(5) })
                            : task.dueDate.slice(5)}
                        </span>
                      </div>

                      <div className="mt-2 border-t border-slate-100 pt-2 pl-5 dark:border-slate-800">
                        <select
                          value={task.status}
                          onChange={(e) =>
                            onChangeStatus(task.id, e.target.value as TaskStatus)
                          }
                          aria-label={t('planner.kanban.moveAria', { title: task.title })}
                          className="h-7 w-full rounded border border-slate-200 bg-slate-50 px-2 text-[11px] text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                        >
                          {TASK_STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {t('planner.kanban.statusOption', {
                                status: tEnum('taskStatus', s),
                              })}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};

