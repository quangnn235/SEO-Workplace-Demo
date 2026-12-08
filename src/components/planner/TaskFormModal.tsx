import React, { useEffect, useMemo, useState } from 'react';
import {
  ContentItem,
  CrawlPage,
  Keyword,
  Project,
  SeoTask,
  TaskCategory,
  TaskPriority,
  TaskStatus,
  TechnicalIssue,
} from '../../types/seo';
import { useI18n } from '../../i18n/I18nContext';
import { Modal } from '../ui/Modal';
import {
  severityToTaskPriority,
  TASK_CATEGORIES,
  TASK_PRIORITIES,
  TASK_STATUSES,
} from './plannerConstants';

export interface TaskModalSubmitValues {
  projectId: string;
  title: string;
  description: string;
  category: TaskCategory;
  priority: TaskPriority;
  status: TaskStatus;
  dueDate: string;
  relatedUrl: string;
  relatedKeyword: string;
  relatedContentId: string | null;
  relatedIssueId: string | null;
}

interface TaskFormModalProps {
  open: boolean;
  editingTask: SeoTask | null;
  initialIssueDraft: TechnicalIssue | null;
  initialDueDate?: string | null;
  activeProjectId: string;
  projects: Project[];
  allKeywords: Keyword[];
  allContentItems: ContentItem[];
  allIssues: TechnicalIssue[];
  allCrawlPages: CrawlPage[];
  onClose: () => void;
  onSubmit: (values: TaskModalSubmitValues) => void;
}

export const TaskFormModal: React.FC<TaskFormModalProps> = ({
  open,
  editingTask,
  initialIssueDraft,
  initialDueDate,
  activeProjectId,
  projects,
  allKeywords,
  allContentItems,
  allIssues,
  allCrawlPages,
  onClose,
  onSubmit,
}) => {
  const { t, tEnum } = useI18n();

  const [projectId, setProjectId] = useState(activeProjectId);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<TaskCategory>('Technical');
  const [priority, setPriority] = useState<TaskPriority>('Medium');
  const [status, setStatus] = useState<TaskStatus>('To Do');
  const [dueDate, setDueDate] = useState('2026-12-16');
  const [relatedUrl, setRelatedUrl] = useState('');
  const [relatedKeyword, setRelatedKeyword] = useState('');
  const [relatedContentId, setRelatedContentId] = useState<string>('');
  const [relatedIssueId, setRelatedIssueId] = useState<string>('');
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (!open) return;
    setFormError('');
    if (editingTask) {
      setProjectId(editingTask.projectId);
      setTitle(editingTask.title);
      setDescription(editingTask.description);
      setCategory(editingTask.category);
      setPriority(editingTask.priority);
      setStatus(editingTask.status);
      setDueDate(editingTask.dueDate || '2026-12-16');
      setRelatedUrl(editingTask.relatedUrl || editingTask.linkedRef || '');
      setRelatedKeyword(editingTask.relatedKeyword || '');
      setRelatedContentId(editingTask.relatedContentId ?? '');
      setRelatedIssueId(editingTask.relatedIssueId ?? '');
    } else if (initialIssueDraft) {
      setProjectId(initialIssueDraft.projectId);
      setTitle(t('planner.modal.fixTitlePrefix', { title: initialIssueDraft.title }));
      setDescription(
        t('planner.modal.issueFixTemplate', {
          desc: initialIssueDraft.description,
          fix: initialIssueDraft.recommendation,
        })
      );
      setCategory('Technical');
      setPriority(severityToTaskPriority(initialIssueDraft.severity));
      setStatus('To Do');
      setDueDate(initialDueDate || '2026-12-15');
      setRelatedUrl(initialIssueDraft.sampleUrl || '');
      setRelatedKeyword('');
      setRelatedContentId('');
      setRelatedIssueId(initialIssueDraft.id);
    } else {
      setProjectId(activeProjectId);
      setTitle('');
      setDescription('');
      setCategory('Technical');
      setPriority('Medium');
      setStatus('To Do');
      setDueDate(initialDueDate || '2026-12-16');
      setRelatedUrl('');
      setRelatedKeyword('');
      setRelatedContentId('');
      setRelatedIssueId('');
    }
  }, [open, editingTask, initialIssueDraft, initialDueDate, activeProjectId, t]);

  const scopedKeywords = useMemo(
    () => allKeywords.filter((k) => k.projectId === projectId),
    [allKeywords, projectId]
  );
  const scopedContent = useMemo(
    () => allContentItems.filter((c) => c.projectId === projectId),
    [allContentItems, projectId]
  );
  const scopedIssues = useMemo(
    () => allIssues.filter((i) => i.projectId === projectId),
    [allIssues, projectId]
  );
  const scopedUrls = useMemo(() => {
    const urls = new Set<string>();
    allCrawlPages
      .filter((p) => p.projectId === projectId)
      .forEach((p) => urls.add(p.url));
    scopedContent.forEach((c) => {
      if (c.slug) urls.add(c.slug);
    });
    return Array.from(urls);
  }, [allCrawlPages, projectId, scopedContent]);

  const handleProjectChange = (nextProjectId: string) => {
    setProjectId(nextProjectId);
    setRelatedContentId('');
    setRelatedIssueId('');
  };

  const handleIssueSelect = (issueId: string) => {
    setRelatedIssueId(issueId);
    const chosen = scopedIssues.find((i) => i.id === issueId);
    if (!chosen) return;
    if (!title.trim()) {
      setTitle(t('planner.modal.fixTitlePrefix', { title: chosen.title }));
    }
    if (!description.trim()) {
      setDescription(
        t('planner.modal.issueFixTemplate', {
          desc: chosen.description,
          fix: chosen.recommendation,
        })
      );
    }
    if (!relatedUrl.trim()) {
      setRelatedUrl(chosen.sampleUrl);
    }
    setPriority(severityToTaskPriority(chosen.severity));
    setCategory('Technical');
  };

  const handleContentSelect = (contentId: string) => {
    setRelatedContentId(contentId);
    const chosen = scopedContent.find((c) => c.id === contentId);
    if (!chosen) return;
    if (!relatedUrl.trim() && chosen.slug) {
      setRelatedUrl(chosen.slug);
    }
    if (!relatedKeyword.trim() && chosen.targetKeyword) {
      setRelatedKeyword(chosen.targetKeyword);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 3) {
      setFormError(t('planner.modal.errors.titleTooShort'));
      return;
    }
    if (!dueDate) {
      setFormError(t('planner.modal.errors.deadlineRequired'));
      return;
    }
    onSubmit({
      projectId,
      title: title.trim(),
      description: description.trim(),
      category,
      priority,
      status,
      dueDate,
      relatedUrl: relatedUrl.trim(),
      relatedKeyword: relatedKeyword.trim(),
      relatedContentId: relatedContentId || null,
      relatedIssueId: relatedIssueId || null,
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={
        editingTask
          ? t('planner.modal.editTitle')
          : initialIssueDraft
          ? t('planner.modal.fromIssueTitle')
          : t('planner.modal.createTitle')
      }
      size="lg"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            {t('common.actions.cancel')}
          </button>
          <button
            type="submit"
            form="seo-planner-task-form"
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            {editingTask ? t('common.actions.saveChanges') : t('planner.modal.createBtn')}
          </button>
        </>
      }
    >
      <form id="seo-planner-task-form" onSubmit={handleSubmit} className="space-y-4">
        {formError && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
            {formError}
          </div>
        )}

        {initialIssueDraft && !editingTask && (
          <div className="rounded-lg border border-blue-200 bg-blue-50/70 px-3.5 py-2.5 text-xs text-blue-900 dark:border-blue-900/60 dark:bg-blue-950/30 dark:text-blue-200">
            {t('planner.modal.issueBannerPrefix')}{' '}
            <span className="font-semibold">{initialIssueDraft.title}</span>{' '}
            {t('planner.modal.issueBannerSeverity', {
              severity: tEnum('issueSeverity', initialIssueDraft.severity),
            })}
          </div>
        )}

        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
            {t('planner.modal.titleLabel')}
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              setFormError('');
            }}
            placeholder={t('planner.modal.titlePlaceholder')}
            className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
            {t('planner.modal.descriptionLabel')}
          </label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={t('planner.modal.descriptionPlaceholder')}
            className="w-full rounded-lg border border-slate-200 bg-white p-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
              {t('planner.modal.projectLabel')}
            </label>
            <select
              value={projectId}
              onChange={(e) => handleProjectChange(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
              {t('planner.modal.statusLabel')}
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as TaskStatus)}
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              {TASK_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {tEnum('taskStatus', s)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
              {t('planner.modal.priorityLabel')}
            </label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as TaskPriority)}
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              {TASK_PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {tEnum('taskPriority', p)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
              {t('planner.modal.deadlineLabel')}
            </label>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
              {t('planner.modal.categoryLabel')}
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as TaskCategory)}
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              {TASK_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {tEnum('taskCategory', c)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
              {t('planner.modal.relatedUrlLabel')}
            </label>
            <input
              type="text"
              list="planner-url-suggestions"
              value={relatedUrl}
              onChange={(e) => setRelatedUrl(e.target.value)}
              placeholder={t('planner.modal.relatedUrlPlaceholder')}
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
            <datalist id="planner-url-suggestions">
              {scopedUrls.map((u) => (
                <option key={u} value={u} />
              ))}
            </datalist>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
              {t('planner.modal.relatedKeywordLabel')}
            </label>
            <input
              type="text"
              list="planner-keyword-suggestions"
              value={relatedKeyword}
              onChange={(e) => setRelatedKeyword(e.target.value)}
              placeholder={t('planner.modal.relatedKeywordPlaceholder')}
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
            <datalist id="planner-keyword-suggestions">
              {scopedKeywords.map((k) => (
                <option key={k.id} value={k.term} />
              ))}
            </datalist>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
              {t('planner.modal.relatedContentLabel')}
            </label>
            <select
              value={relatedContentId}
              onChange={(e) => handleContentSelect(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              <option value="">{t('planner.modal.noLinkedContent')}</option>
              {scopedContent.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title} ({tEnum('contentStatus', c.status)})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
              {t('planner.modal.relatedIssueLabel')}
            </label>
            <select
              value={relatedIssueId}
              onChange={(e) => handleIssueSelect(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              <option value="">{t('planner.modal.noLinkedIssue')}</option>
              {scopedIssues.map((i) => (
                <option key={i.id} value={i.id}>
                  [{tEnum('issueSeverity', i.severity)}] {i.title}
                </option>
              ))}
            </select>
          </div>
        </div>

        {editingTask && (
          <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
            <span>{t('planner.modal.createdMeta', { date: editingTask.createdAt })}</span>
            <span>{t('planner.modal.assigneeMeta', { name: editingTask.assignee })}</span>
          </div>
        )}
      </form>
    </Modal>
  );
};

