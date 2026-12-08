import React, { useMemo, useState } from 'react';
import {
  ArrowRightLeft,
  Edit3,
  FolderPlus,
  Layers,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { Keyword, KeywordCluster } from '../../types/seo';
import { Modal } from '../ui/Modal';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { useI18n } from '../../i18n/I18nContext';

interface KeywordGroupingPanelProps {
  projectName: string;
  clusters: KeywordCluster[];
  keywords: Keyword[];
  onCreateGroup: (name: string, pillarTopic: string) => KeywordCluster;
  onRenameGroup: (clusterId: string, name: string, pillarTopic: string) => void;
  onDeleteGroup: (clusterId: string) => void;
  onMoveKeywords: (keywordIds: string[], targetClusterId: string | null) => void;
  onOpenAddKeyword: (defaultClusterId: string | null) => void;
}

export const KeywordGroupingPanel: React.FC<KeywordGroupingPanelProps> = ({
  projectName,
  clusters,
  keywords,
  onCreateGroup,
  onRenameGroup,
  onDeleteGroup,
  onMoveKeywords,
  onOpenAddKeyword,
}) => {
  const { t, tEnum, formatNumber } = useI18n();
  const [selectedGroupId, setSelectedGroupId] = useState<string>(
    clusters[0]?.id ?? '__ungrouped'
  );
  const [selectedKwIds, setSelectedKwIds] = useState<string[]>([]);
  const [bulkMoveTarget, setBulkMoveTarget] = useState<string>('');
  const [assignQuery, setAssignQuery] = useState('');

  // Create / Rename modal state
  const [groupModalOpen, setGroupModalOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState<KeywordCluster | null>(null);
  const [groupName, setGroupName] = useState('');
  const [groupPillar, setGroupPillar] = useState('');
  const [groupError, setGroupError] = useState('');

  const [deleteTarget, setDeleteTarget] = useState<KeywordCluster | null>(null);

  const effectiveGroupId = useMemo(() => {
    if (selectedGroupId === '__ungrouped') return '__ungrouped';
    if (clusters.some((c) => c.id === selectedGroupId)) return selectedGroupId;
    return clusters[0]?.id ?? '__ungrouped';
  }, [selectedGroupId, clusters]);

  const groupStats = useMemo(() => {
    const map: Record<string, { count: number; volume: number }> = {
      __ungrouped: { count: 0, volume: 0 },
    };
    clusters.forEach((c) => {
      map[c.id] = { count: 0, volume: 0 };
    });
    keywords.forEach((k) => {
      const key = k.clusterId && map[k.clusterId] ? k.clusterId : '__ungrouped';
      map[key].count += 1;
      map[key].volume += k.searchVolume ?? 0;
    });
    return map;
  }, [clusters, keywords]);

  const activeCluster = useMemo(
    () => clusters.find((c) => c.id === effectiveGroupId) ?? null,
    [clusters, effectiveGroupId]
  );

  const memberKeywords = useMemo(() => {
    if (effectiveGroupId === '__ungrouped') {
      return keywords.filter((k) => !k.clusterId || !clusters.some((c) => c.id === k.clusterId));
    }
    return keywords.filter((k) => k.clusterId === effectiveGroupId);
  }, [keywords, clusters, effectiveGroupId]);

  const assignableKeywords = useMemo(() => {
    const q = assignQuery.trim().toLowerCase();
    return keywords
      .filter((k) => {
        if (effectiveGroupId === '__ungrouped') {
          return k.clusterId !== null;
        }
        return k.clusterId !== effectiveGroupId;
      })
      .filter((k) => (!q ? true : k.term.toLowerCase().includes(q)));
  }, [keywords, effectiveGroupId, assignQuery]);

  const clusterNameMap = useMemo(() => {
    const map: Record<string, string> = {};
    clusters.forEach((c) => {
      map[c.id] = c.name;
    });
    return map;
  }, [clusters]);

  const openCreateModal = () => {
    setEditingGroup(null);
    setGroupName('');
    setGroupPillar('');
    setGroupError('');
    setGroupModalOpen(true);
  };

  const openRenameModal = (cluster: KeywordCluster) => {
    setEditingGroup(cluster);
    setGroupName(cluster.name);
    setGroupPillar(cluster.pillarTopic);
    setGroupError('');
    setGroupModalOpen(true);
  };

  const handleSaveGroup = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = groupName.trim();
    const cleanPillar = groupPillar.trim() || cleanName;
    if (cleanName.length < 2) {
      setGroupError(t('keywords.grouping.errors.nameRequired'));
      return;
    }
    const duplicate = clusters.some(
      (c) =>
        c.name.toLowerCase() === cleanName.toLowerCase() &&
        c.id !== editingGroup?.id
    );
    if (duplicate) {
      setGroupError(t('keywords.grouping.errors.duplicateName'));
      return;
    }

    if (editingGroup) {
      onRenameGroup(editingGroup.id, cleanName, cleanPillar);
    } else {
      const created = onCreateGroup(cleanName, cleanPillar);
      setSelectedGroupId(created.id);
    }
    setGroupModalOpen(false);
  };

  const toggleKwSelection = (id: string) => {
    setSelectedKwIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const selectAllMembers = () => {
    const memberIds = memberKeywords.map((k) => k.id);
    const allSelected = memberIds.length > 0 && memberIds.every((id) => selectedKwIds.includes(id));
    if (allSelected) {
      setSelectedKwIds([]);
    } else {
      setSelectedKwIds(memberIds);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left: Group Directory */}
      <div className="space-y-3 lg:col-span-4">
        <div className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-slate-400" />
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {t('keywords.grouping.groupsCountTitle', { count: clusters.length })}
              </h2>
            </div>
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
            >
              <FolderPlus className="h-3.5 w-3.5" />
              {t('keywords.grouping.newGroup')}
            </button>
          </div>

          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {clusters.map((cluster) => {
              const stat = groupStats[cluster.id] ?? { count: 0, volume: 0 };
              const isSelected = effectiveGroupId === cluster.id;
              return (
                <div
                  key={cluster.id}
                  className={`flex items-center justify-between gap-2 px-4 py-3 transition-colors ${
                    isSelected
                      ? 'bg-blue-50/70 dark:bg-blue-950/30'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedGroupId(cluster.id);
                      setSelectedKwIds([]);
                    }}
                    className="min-w-0 flex-1 text-left"
                  >
                    <div
                      className={`truncate text-sm font-medium ${
                        isSelected
                          ? 'text-blue-700 dark:text-blue-300'
                          : 'text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      {cluster.name}
                    </div>
                    <div className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      {cluster.pillarTopic} ·{' '}
                      {t('keywords.grouping.keywordsInGroup', {
                        count: stat.count,
                        volume: formatNumber(stat.volume),
                      })}
                    </div>
                  </button>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openRenameModal(cluster)}
                      aria-label={t('keywords.grouping.renameGroupAria', { name: cluster.name })}
                      title={t('keywords.grouping.renameTooltip')}
                      className="rounded-md p-1.5 text-slate-400 hover:bg-white hover:text-slate-800 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(cluster)}
                      aria-label={t('keywords.grouping.deleteGroupAria', { name: cluster.name })}
                      title={t('keywords.grouping.deleteTooltip')}
                      className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}

            {/* Ungrouped Bucket */}
            <button
              type="button"
              onClick={() => {
                setSelectedGroupId('__ungrouped');
                setSelectedKwIds([]);
              }}
              className={`flex w-full items-center justify-between px-4 py-3 text-left transition-colors ${
                effectiveGroupId === '__ungrouped'
                  ? 'bg-blue-50/70 dark:bg-blue-950/30'
                  : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
              }`}
            >
              <div>
                <div
                  className={`text-sm font-medium ${
                    effectiveGroupId === '__ungrouped'
                      ? 'text-blue-700 dark:text-blue-300'
                      : 'text-slate-800 dark:text-slate-200'
                  }`}
                >
                  {t('keywords.grouping.ungroupedBucket')}
                </div>
                <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {t('keywords.grouping.keywordsInGroup', {
                    count: groupStats.__ungrouped.count,
                    volume: formatNumber(groupStats.__ungrouped.volume),
                  })}
                </div>
              </div>
            </button>
          </div>
        </div>
      </div>

      {/* Right: Selected Group Members + Assign/Move Controls */}
      <div className="space-y-5 lg:col-span-8">
        <div className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {activeCluster ? activeCluster.name : t('keywords.grouping.ungroupedBucket')}
              </h3>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {activeCluster
                  ? t('keywords.grouping.pillarTopicSummary', {
                      pillar: activeCluster.pillarTopic,
                      count: memberKeywords.length,
                    })
                  : t('keywords.grouping.ungroupedSubtitle', {
                      count: memberKeywords.length,
                      project: projectName,
                    })}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {activeCluster && (
                <button
                  type="button"
                  onClick={() => openRenameModal(activeCluster)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  {t('keywords.grouping.renameButton')}
                </button>
              )}
              <button
                type="button"
                onClick={() => onOpenAddKeyword(activeCluster ? activeCluster.id : null)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
              >
                <Plus className="h-3.5 w-3.5" />
                {activeCluster
                  ? t('keywords.grouping.addToGroup')
                  : t('keywords.grouping.addToList')}
              </button>
            </div>
          </div>

          {/* Bulk Move Bar inside Group */}
          {selectedKwIds.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-blue-200 bg-blue-50/70 px-5 py-2.5 dark:border-blue-900 dark:bg-blue-950/30">
              <span className="text-xs font-medium text-blue-900 dark:text-blue-200 tabular-nums">
                {t('keywords.grouping.selectedCount', { count: selectedKwIds.length })}
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={bulkMoveTarget}
                  onChange={(e) => setBulkMoveTarget(e.target.value)}
                  aria-label={t('keywords.grouping.moveSelectedAria')}
                  className="h-8 rounded-lg border border-blue-200 bg-white px-2.5 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                >
                  <option value="">{t('keywords.grouping.moveToGroupPlaceholder')}</option>
                  {clusters
                    .filter((c) => c.id !== effectiveGroupId)
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  {effectiveGroupId !== '__ungrouped' && (
                    <option value="__none">{t('keywords.ungrouped')}</option>
                  )}
                </select>
                <button
                  type="button"
                  disabled={!bulkMoveTarget}
                  onClick={() => {
                    onMoveKeywords(
                      selectedKwIds,
                      bulkMoveTarget === '__none' ? null : bulkMoveTarget
                    );
                    setSelectedKwIds([]);
                    setBulkMoveTarget('');
                  }}
                  className="inline-flex h-8 items-center gap-1 rounded-lg bg-blue-600 px-3 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  <ArrowRightLeft className="h-3 w-3" />
                  {t('keywords.grouping.moveSelected')}
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedKwIds([])}
                  className="h-8 px-2 text-xs text-slate-600 hover:text-slate-900 dark:text-slate-300"
                >
                  {t('common.actions.clear')}
                </button>
              </div>
            </div>
          )}

          {memberKeywords.length === 0 ? (
            <div className="px-5 py-10 text-center text-sm text-slate-500 dark:text-slate-400">
              {t('keywords.grouping.emptyGroupMessage')}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
                    <th className="w-10 px-4 py-2.5">
                      <input
                        type="checkbox"
                        checked={
                          memberKeywords.length > 0 &&
                          memberKeywords.every((k) => selectedKwIds.includes(k.id))
                        }
                        onChange={selectAllMembers}
                        aria-label={t('keywords.grouping.selectAllInGroupAria')}
                        className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                      />
                    </th>
                    <th className="px-4 py-2.5">{t('keywords.columns.keyword')}</th>
                    <th className="px-4 py-2.5">{t('keywords.grouping.colIntent')}</th>
                    <th className="px-4 py-2.5 text-right">{t('keywords.grouping.colVolume')}</th>
                    <th className="px-4 py-2.5 text-right">{t('keywords.grouping.colMoveGroup')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {memberKeywords.map((kw) => (
                    <tr
                      key={kw.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                    >
                      <td className="px-4 py-2.5">
                        <input
                          type="checkbox"
                          checked={selectedKwIds.includes(kw.id)}
                          onChange={() => toggleKwSelection(kw.id)}
                          aria-label={t('keywords.aria.selectKeyword', { term: kw.term })}
                          className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                        />
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="font-medium text-slate-900 dark:text-slate-100">
                          {kw.term}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          {tEnum('keywordRole', kw.keywordRole)} ·{' '}
                          {t('keywords.priorityValue', {
                            priority: tEnum('keywordPriority', kw.priority),
                          })}
                        </div>
                      </td>
                      <td className="px-4 py-2.5 text-xs text-slate-600 dark:text-slate-300">
                        {tEnum('searchIntent', kw.intent)}
                      </td>
                      <td className="px-4 py-2.5 text-right font-medium tabular-nums text-slate-900 dark:text-slate-100">
                        {kw.searchVolume !== null ? formatNumber(kw.searchVolume) : '—'}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <select
                          value={kw.clusterId ?? '__none'}
                          onChange={(e) => {
                            const nextVal = e.target.value;
                            onMoveKeywords([kw.id], nextVal === '__none' ? null : nextVal);
                          }}
                          aria-label={t('keywords.grouping.moveToGroupAria', { term: kw.term })}
                          className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                        >
                          <option value="__none">{t('keywords.ungrouped')}</option>
                          {clusters.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Assign / Pull Keywords into Active Group */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {activeCluster
                  ? t('keywords.grouping.assignToGroupHeading', { name: activeCluster.name })
                  : t('keywords.grouping.moveToUngroupedHeading')}
              </h4>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {t('keywords.grouping.assignToGroupHint')}
              </p>
            </div>
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={assignQuery}
                onChange={(e) => setAssignQuery(e.target.value)}
                placeholder={t('keywords.grouping.filterKeywordsPlaceholder')}
                className="h-8 w-56 rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>

          {assignableKeywords.length === 0 ? (
            <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
              {t('keywords.grouping.allAssignedNote', { project: projectName })}
            </p>
          ) : (
            <div className="mt-3 max-h-60 divide-y divide-slate-200 overflow-y-auto rounded-lg border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
              {assignableKeywords.map((kw) => (
                <div
                  key={kw.id}
                  className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs hover:bg-slate-50 dark:hover:bg-slate-800/40"
                >
                  <div className="min-w-0">
                    <div className="truncate font-medium text-slate-900 dark:text-slate-100">
                      {kw.term}
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                      {t('keywords.grouping.currentlyIn', {
                        group: kw.clusterId
                          ? clusterNameMap[kw.clusterId] ?? t('keywords.ungrouped')
                          : t('keywords.ungrouped'),
                        intent: tEnum('searchIntent', kw.intent),
                        vol:
                          kw.searchVolume !== null
                            ? t('keywords.grouping.volShort', { vol: formatNumber(kw.searchVolume) })
                            : t('keywords.grouping.noVolShort'),
                      })}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onMoveKeywords([kw.id], activeCluster ? activeCluster.id : null)
                    }
                    className="shrink-0 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-blue-600 hover:border-blue-300 hover:bg-blue-50 dark:border-slate-700 dark:bg-slate-800 dark:text-blue-400 dark:hover:bg-blue-950/40"
                  >
                    {activeCluster
                      ? t('keywords.grouping.assignHere')
                      : t('keywords.grouping.ungroupAction')}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Create / Rename Group Modal */}
      <Modal
        open={groupModalOpen}
        onClose={() => setGroupModalOpen(false)}
        title={
          editingGroup
            ? t('keywords.grouping.renameModalTitle')
            : t('keywords.grouping.createModalTitle')
        }
        size="sm"
        footer={
          <>
            <button
              type="button"
              onClick={() => setGroupModalOpen(false)}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              {t('common.actions.cancel')}
            </button>
            <button
              type="submit"
              form="group-editor-form"
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              {editingGroup
                ? t('keywords.grouping.saveGroupButton')
                : t('keywords.grouping.createButton')}
            </button>
          </>
        }
      >
        <form id="group-editor-form" onSubmit={handleSaveGroup} className="space-y-4">
          {groupError && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
              {groupError}
            </div>
          )}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
              {t('keywords.grouping.groupNameLabel')}
            </label>
            <input
              type="text"
              value={groupName}
              onChange={(e) => {
                setGroupName(e.target.value);
                setGroupError('');
              }}
              placeholder={t('keywords.grouping.groupNamePlaceholder')}
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
              {t('keywords.grouping.pillarTopicLabel')}
            </label>
            <input
              type="text"
              value={groupPillar}
              onChange={(e) => setGroupPillar(e.target.value)}
              placeholder={t('keywords.grouping.pillarTopicPlaceholder')}
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            onDeleteGroup(deleteTarget.id);
            if (selectedGroupId === deleteTarget.id) {
              setSelectedGroupId('__ungrouped');
            }
          }
        }}
        title={t('keywords.grouping.deleteGroupConfirmTitle')}
        description={
          deleteTarget
            ? t('keywords.grouping.deleteGroupConfirmDesc', {
                name: deleteTarget.name,
                project: projectName,
              })
            : ''
        }
        confirmLabel={t('keywords.grouping.deleteGroupConfirmButton')}
      />
    </div>
  );
};
