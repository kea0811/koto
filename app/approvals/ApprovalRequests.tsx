'use client';

import { useState, useEffect, useMemo } from 'react';
import { useToast } from '@/hooks/useToast';
import { triggerApprovalUpdate } from '@/lib/events/approvalEvents';
import { apiClient, handleApiResponse } from '@/lib/utils/api-client';
import { 
  Check, 
  X, 
  Clock, 
  User, 
  Calendar, 
  FileText,
  AlertCircle,
  Loader2,
  ChevronDown,
  ChevronRight,
  CheckSquare,
  Square,
  Users,
  Hash,
  Languages,
  Trash2,
  FolderOpen
} from 'lucide-react';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import customParseFormat from 'dayjs/plugin/customParseFormat';

dayjs.extend(relativeTime);
dayjs.extend(customParseFormat);

interface ApprovalRequest {
  id: string;
  type: 'delete_key' | 'add_key' | 'update_translation' | 'delete_project';
  status: 'pending' | 'approved' | 'rejected';
  project: {
    id: string;
    name: string;
  };
  team: {
    id: string;
    name: string;
  };
  key?: {
    key: string;
    description?: string;
  };
  translation?: {
    language: string;
    current_value?: string;
    new_value: string;
  };
  requested_by: {
    user_id: string;
    user_name: string;
  };
  approved_by?: {
    user_id: string;
    user_name: string;
    approved_at: string;
  };
  rejected_by?: {
    user_id: string;
    user_name: string;
    rejected_at: string;
    reason?: string;
  };
  created_at: string;
  can_approve: boolean;
}

interface GroupedApprovals {
  user_id: string;
  user_name: string;
  items: ApprovalRequest[];
  pending_count: number;
  total_count: number;
}

export default function ApprovalRequests() {
  const [approvals, setApprovals] = useState<ApprovalRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingIds, setProcessingIds] = useState<Set<string>>(new Set());
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());
  const [filter, setFilter] = useState<'all' | 'pending'>('pending');
  const [viewMode, setViewMode] = useState<'as-approver' | 'my-requests'>('as-approver');
  const [rejectModalData, setRejectModalData] = useState<{ ids: string[], reason: string } | null>(null);
  const toast = useToast();

  useEffect(() => {
    fetchApprovals();
  }, [filter, viewMode]);

  const fetchApprovals = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        filter,
        role: viewMode === 'as-approver' ? 'approver' : 'requester'
      });
      
      const response = await apiClient.get(`/api/approvals?${params}`);
      const data = await handleApiResponse(response);
      
      if (data.success) {
        setApprovals(data.approvals);
      }
    } catch (error) {
      console.error('Error fetching approvals:', error);
      toast.error('Failed to fetch approval requests');
    } finally {
      setLoading(false);
    }
  };

  // Group approvals by user
  const groupedApprovals = useMemo(() => {
    const groups = new Map<string, GroupedApprovals>();
    
    approvals.forEach(approval => {
      if (!approval?.requested_by?.user_id) return; // Skip if no user data
      
      const userId = approval.requested_by.user_id;
      const userName = approval.requested_by.user_name || 'Unknown User';
      
      if (!groups.has(userId)) {
        groups.set(userId, {
          user_id: userId,
          user_name: userName,
          items: [],
          pending_count: 0,
          total_count: 0
        });
      }
      
      const group = groups.get(userId)!;
      group.items.push(approval);
      group.total_count++;
      if (approval.status === 'pending' && approval.can_approve) {
        group.pending_count++;
      }
    });
    
    return Array.from(groups.values()).sort((a, b) => b.pending_count - a.pending_count);
  }, [approvals]);

  const handleToggleGroup = (userId: string) => {
    setExpandedGroups(prev => {
      const next = new Set(prev);
      if (next.has(userId)) {
        next.delete(userId);
        // Deselect all items in this group when collapsing
        const groupItems = groupedApprovals.find(g => g.user_id === userId)?.items || [];
        groupItems.forEach(item => {
          setSelectedIds(prev => {
            const updated = new Set(prev);
            updated.delete(item.id);
            return updated;
          });
        });
      } else {
        next.add(userId);
      }
      return next;
    });
  };

  const handleSelectAll = (group: GroupedApprovals) => {
    const pendingItems = group.items.filter(item => item.status === 'pending' && item.can_approve);
    const allSelected = pendingItems.every(item => selectedIds.has(item.id));
    
    if (allSelected) {
      // Deselect all
      setSelectedIds(prev => {
        const next = new Set(prev);
        pendingItems.forEach(item => next.delete(item.id));
        return next;
      });
    } else {
      // Select all
      setSelectedIds(prev => {
        const next = new Set(prev);
        pendingItems.forEach(item => next.add(item.id));
        return next;
      });
    }
  };

  const handleSelectItem = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleBulkApprove = async () => {
    if (selectedIds.size === 0) {
      toast.error('Please select items to approve');
      return;
    }

    const idsToApprove = Array.from(selectedIds);
    setProcessingIds(new Set(idsToApprove));

    try {
      const response = await apiClient.post('/api/approvals/bulk', {
        action: 'approve',
        approval_ids: idsToApprove
      });

      const data = await handleApiResponse(response);

      if (data.success) {
        toast.success(`Successfully approved ${data.processed} items`);
        setSelectedIds(new Set());
        fetchApprovals();
        triggerApprovalUpdate();
      } else {
        toast.error(data.error || 'Failed to approve items');
      }
    } catch (error) {
      console.error('Error approving items:', error);
      toast.error('Failed to approve items');
    } finally {
      setProcessingIds(new Set());
    }
  };

  const handleBulkReject = async () => {
    if (selectedIds.size === 0) {
      toast.error('Please select items to reject');
      return;
    }

    setRejectModalData({
      ids: Array.from(selectedIds),
      reason: ''
    });
  };

  const confirmBulkReject = async () => {
    if (!rejectModalData) return;

    setProcessingIds(new Set(rejectModalData.ids));

    try {
      const response = await apiClient.post('/api/approvals/bulk', {
        action: 'reject',
        approval_ids: rejectModalData.ids,
        reason: rejectModalData.reason
      });

      const data = await handleApiResponse(response);

      if (data.success) {
        toast.success(`Successfully rejected ${data.processed} items`);
        setSelectedIds(new Set());
        setRejectModalData(null);
        fetchApprovals();
        triggerApprovalUpdate();
      } else {
        toast.error(data.error || 'Failed to reject items');
      }
    } catch (error) {
      console.error('Error rejecting items:', error);
      toast.error('Failed to reject items');
    } finally {
      setProcessingIds(new Set());
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'delete_key':
        return <Trash2 className="w-4 h-4 text-red-500" />;
      case 'add_key':
        return <Hash className="w-4 h-4 text-green-500" />;
      case 'update_translation':
        return <Languages className="w-4 h-4 text-blue-500" />;
      case 'delete_project':
        return <FolderOpen className="w-4 h-4 text-red-500" />;
      default:
        return <FileText className="w-4 h-4 text-gray-500" />;
    }
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'delete_key':
        return 'Delete Key';
      case 'add_key':
        return 'Add Key';
      case 'update_translation':
        return 'Update Translation';
      case 'delete_project':
        return 'Delete Project';
      default:
        return type;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-gray-500" />
      </div>
    );
  }

  const pendingCount = approvals.filter(a => a.status === 'pending' && a.can_approve).length;
  const totalSelected = selectedIds.size;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white dark:bg-gray-900 rounded-lg p-6 border border-gray-200 dark:border-gray-700">
        <h1 className="text-2xl font-bold mb-2">Approval Requests</h1>
        <p className="text-gray-600 dark:text-gray-400">
          Review and manage approval requests from your team members
        </p>

        <div className="flex items-center justify-between mt-6">
          <div className="flex gap-2">
            <button
              onClick={() => setViewMode('as-approver')}
              className={`px-4 py-2 rounded-lg transition-colors ${
                viewMode === 'as-approver'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
              }`}
            >
              As Approver
              {viewMode === 'as-approver' && pendingCount > 0 && (
                <span className="ml-2 px-2 py-0.5 bg-red-500 text-white text-xs rounded-full">
                  {pendingCount}
                </span>
              )}
            </button>
            <button
              onClick={() => setViewMode('my-requests')}
              className={`px-4 py-2 rounded-lg transition-colors ${
                viewMode === 'my-requests'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
              }`}
            >
              My Requests
            </button>
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => setFilter('pending')}
              className={`px-4 py-2 rounded-lg transition-colors ${
                filter === 'pending'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
              }`}
            >
              Pending Only
            </button>
            <button
              onClick={() => setFilter('all')}
              className={`px-4 py-2 rounded-lg transition-colors ${
                filter === 'all'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
              }`}
            >
              All Requests
            </button>
          </div>
        </div>

        {/* Bulk Actions */}
        {viewMode === 'as-approver' && totalSelected > 0 && (
          <div className="mt-4 p-4 bg-indigo-50 dark:bg-indigo-900/20 rounded-lg border border-indigo-200 dark:border-indigo-800">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-indigo-700 dark:text-indigo-300">
                {totalSelected} item{totalSelected !== 1 ? 's' : ''} selected
              </span>
              <div className="flex gap-2">
                <button
                  onClick={handleBulkApprove}
                  disabled={processingIds.size > 0}
                  className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 flex items-center gap-2"
                >
                  {processingIds.size > 0 ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Check className="w-4 h-4" />
                  )}
                  Approve Selected
                </button>
                <button
                  onClick={handleBulkReject}
                  disabled={processingIds.size > 0}
                  className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 flex items-center gap-2"
                >
                  <X className="w-4 h-4" />
                  Reject Selected
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Grouped Approvals */}
      {groupedApprovals.length === 0 ? (
        <div className="bg-white dark:bg-gray-900 rounded-lg p-8 text-center border border-gray-200 dark:border-gray-700">
          <AlertCircle className="w-12 h-12 text-gray-400 mx-auto mb-3" />
          <p className="text-gray-600 dark:text-gray-400">No approval requests found</p>
        </div>
      ) : (
        <div className="space-y-4">
          {groupedApprovals.map((group) => {
            const isExpanded = expandedGroups.has(group.user_id);
            const groupPendingItems = group.items.filter(item => item.status === 'pending' && item.can_approve);
            const allGroupSelected = groupPendingItems.length > 0 && 
              groupPendingItems.every(item => selectedIds.has(item.id));
            const someGroupSelected = groupPendingItems.some(item => selectedIds.has(item.id));

            return (
              <div key={group.user_id} className="bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
                {/* Group Header */}
                <div className="p-4 bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      {viewMode === 'as-approver' && groupPendingItems.length > 0 && (
                        <button
                          onClick={() => handleSelectAll(group)}
                          className="p-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded transition-colors"
                        >
                          {allGroupSelected ? (
                            <CheckSquare className="w-5 h-5 text-indigo-600" />
                          ) : someGroupSelected ? (
                            <div className="w-5 h-5 border-2 border-indigo-600 rounded bg-indigo-100 dark:bg-indigo-900/50" />
                          ) : (
                            <Square className="w-5 h-5 text-gray-400" />
                          )}
                        </button>
                      )}
                      <button
                        onClick={() => handleToggleGroup(group.user_id)}
                        className="flex items-center gap-2 hover:bg-gray-200 dark:hover:bg-gray-700 px-2 py-1 rounded transition-colors"
                      >
                        {isExpanded ? (
                          <ChevronDown className="w-5 h-5 text-gray-500" />
                        ) : (
                          <ChevronRight className="w-5 h-5 text-gray-500" />
                        )}
                        <User className="w-5 h-5 text-gray-500" />
                        <span className="font-medium text-gray-900 dark:text-white">
                          {group.user_name}
                        </span>
                      </button>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-sm text-gray-600 dark:text-gray-400">
                        {group.total_count} request{group.total_count !== 1 ? 's' : ''}
                      </span>
                      {group.pending_count > 0 && (
                        <span className="px-2 py-1 bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400 text-xs rounded-full">
                          {group.pending_count} pending
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Group Items */}
                {isExpanded && (
                  <div className="divide-y divide-gray-200 dark:divide-gray-700">
                    {group.items.map((approval) => {
                      const canSelect = approval.status === 'pending' && approval.can_approve;
                      const isSelected = selectedIds.has(approval.id);
                      const isProcessing = processingIds.has(approval.id);

                      return (
                        <div
                          key={approval.id}
                          className={`p-4 transition-colors ${
                            isSelected ? 'bg-indigo-50 dark:bg-indigo-900/20' : 'hover:bg-gray-50 dark:hover:bg-gray-800/50'
                          } ${isProcessing ? 'opacity-50' : ''}`}
                        >
                          <div className="flex items-start gap-3">
                            {viewMode === 'as-approver' && canSelect && (
                              <button
                                onClick={() => handleSelectItem(approval.id)}
                                disabled={isProcessing}
                                className="mt-1 p-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded transition-colors"
                              >
                                {isSelected ? (
                                  <CheckSquare className="w-5 h-5 text-indigo-600" />
                                ) : (
                                  <Square className="w-5 h-5 text-gray-400" />
                                )}
                              </button>
                            )}
                            
                            <div className="flex-1">
                              <div className="flex items-start justify-between">
                                <div className="flex items-center gap-2 mb-2">
                                  {getTypeIcon(approval.type)}
                                  <span className="text-sm font-medium text-gray-900 dark:text-white">
                                    {getTypeLabel(approval.type)}
                                  </span>
                                  <span className={`px-2 py-0.5 text-xs rounded-full ${
                                    approval.status === 'pending'
                                      ? 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400'
                                      : approval.status === 'approved'
                                      ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400'
                                      : 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400'
                                  }`}>
                                    {approval.status}
                                  </span>
                                </div>
                                
                                <div className="text-xs text-gray-500 dark:text-gray-400">
                                  {(() => {
                                    if (!approval.created_at) return 'Recently';
                                    const date = dayjs(approval.created_at);
                                    const now = dayjs();
                                    const diffHours = now.diff(date, 'hour');
                                    const diffMinutes = now.diff(date, 'minute');
                                    
                                    // Handle dates that appear to be in the future or very old
                                    if (Math.abs(diffHours) > 24 * 30) {
                                      // If more than 30 days difference, show the actual date
                                      return date.format('MMM D, YYYY');
                                    }
                                    
                                    if (diffMinutes < 1) return 'Just now';
                                    if (diffMinutes < 60) return `${Math.abs(diffMinutes)} minute${Math.abs(diffMinutes) !== 1 ? 's' : ''} ago`;
                                    if (diffHours < 24) return `${Math.abs(diffHours)} hour${Math.abs(diffHours) !== 1 ? 's' : ''} ago`;
                                    return date.fromNow();
                                  })()}
                                </div>
                              </div>

                              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 text-sm">
                                {/* Left Column - Basic Info */}
                                <div className="space-y-3">
                                  <div className="p-3 bg-gray-50 dark:bg-gray-800/50 rounded-lg">
                                    <h4 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">
                                      Request Details
                                    </h4>
                                    <div className="space-y-2">
                                      <div>
                                        <span className="text-xs text-gray-600 dark:text-gray-400">Project:</span>
                                        <p className="font-medium text-gray-900 dark:text-white">
                                          {approval.project?.name || 'Unknown Project'}
                                        </p>
                                      </div>
                                      <div>
                                        <span className="text-xs text-gray-600 dark:text-gray-400">Team:</span>
                                        <p className="font-medium text-gray-900 dark:text-white">
                                          {approval.team?.name || 'Unknown Team'}
                                        </p>
                                      </div>
                                      {approval.key?.key && (
                                        <div>
                                          <span className="text-xs text-gray-600 dark:text-gray-400">Translation Key:</span>
                                          <p className="font-mono text-xs bg-gray-100 dark:bg-gray-700 p-1.5 rounded mt-1 break-all">
                                            {approval.key.key}
                                          </p>
                                        </div>
                                      )}
                                      {approval.key?.description && (
                                        <div>
                                          <span className="text-xs text-gray-600 dark:text-gray-400">Description:</span>
                                          <p className="text-sm text-gray-700 dark:text-gray-300 mt-1">
                                            {approval.key.description}
                                          </p>
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                </div>

                                {/* Middle/Right Columns - Translation Changes */}
                                {(approval.translation?.language || approval.type === 'update_translation') && (
                                  <div className="lg:col-span-2 space-y-3">
                                    <div className="p-3 bg-gray-50 dark:bg-gray-800/50 rounded-lg">
                                      <div className="flex items-center gap-2 mb-3">
                                        <Languages className="w-4 h-4 text-blue-500" />
                                        <h4 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                          Translation Changes
                                        </h4>
                                        {approval.translation?.language && (
                                          <span className="ml-auto px-3 py-1.5 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 text-sm rounded-full font-medium flex items-center gap-2">
                                            {(() => {
                                              const flags: Record<string, string> = {
                                                'English': '🇬🇧',
                                                'Spanish': '🇪🇸',
                                                'French': '🇫🇷',
                                                'German': '🇩🇪',
                                                'Italian': '🇮🇹',
                                                'Portuguese': '🇵🇹',
                                                'Russian': '🇷🇺',
                                                'Japanese': '🇯🇵',
                                                'Korean': '🇰🇷',
                                                'Chinese (Simplified)': '🇨🇳',
                                                'Chinese (Traditional)': '🇹🇼',
                                                'Arabic': '🇸🇦',
                                                'Hindi': '🇮🇳',
                                                'Turkish': '🇹🇷',
                                                'Polish': '🇵🇱',
                                                'Dutch': '🇳🇱',
                                                'Swedish': '🇸🇪',
                                                'Danish': '🇩🇰',
                                                'Norwegian': '🇳🇴',
                                                'Finnish': '🇫🇮'
                                              };
                                              const flag = flags[approval.translation.language] || '🌐';
                                              return (
                                                <>
                                                  <span className="text-base">{flag}</span>
                                                  <span>{approval.translation.language}</span>
                                                </>
                                              );
                                            })()}
                                          </span>
                                        )}
                                      </div>
                                      
                                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                        {/* Current Value */}
                                        <div className="space-y-1">
                                          <div className="flex items-center gap-1">
                                            <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                                            <span className="text-xs font-semibold text-red-600 dark:text-red-400">
                                              Current Translation
                                            </span>
                                          </div>
                                          <div className="p-3 bg-white dark:bg-gray-900 rounded border border-red-200 dark:border-red-800/50 min-h-[80px]">
                                            <p className="text-sm text-gray-700 dark:text-gray-300">
                                              {approval.translation?.current_value || 
                                               <span className="text-gray-400 dark:text-gray-500 italic">(no current translation)</span>}
                                            </p>
                                          </div>
                                        </div>
                                        
                                        {/* New Value */}
                                        <div className="space-y-1">
                                          <div className="flex items-center gap-1">
                                            <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                                            <span className="text-xs font-semibold text-green-600 dark:text-green-400">
                                              Proposed Translation
                                            </span>
                                          </div>
                                          <div className="p-3 bg-white dark:bg-gray-900 rounded border border-green-200 dark:border-green-800/50 min-h-[80px]">
                                            <p className="text-sm text-gray-700 dark:text-gray-300 font-medium">
                                              {approval.translation?.new_value || 
                                               <span className="text-gray-400 dark:text-gray-500 italic">(no new value)</span>}
                                            </p>
                                          </div>
                                        </div>
                                      </div>
                                      
                                      {/* Change Summary */}
                                      <div className="mt-3 p-2 bg-yellow-50 dark:bg-yellow-900/20 rounded border border-yellow-200 dark:border-yellow-800/50">
                                        <div className="flex items-start gap-2">
                                          <AlertCircle className="w-3.5 h-3.5 text-yellow-600 dark:text-yellow-400 mt-0.5" />
                                          <div className="text-xs text-yellow-700 dark:text-yellow-300">
                                            {approval.translation?.current_value ? 
                                              'This change will update the existing translation' : 
                                              'This will add a new translation where none existed before'}
                                          </div>
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                )}
                                
                                {/* If no translation data, show placeholder */}
                                {!approval.translation?.language && approval.type !== 'update_translation' && (
                                  <div className="lg:col-span-2">
                                    <div className="p-8 bg-gray-50 dark:bg-gray-800/50 rounded-lg text-center">
                                      <FileText className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                                      <p className="text-sm text-gray-500 dark:text-gray-400">
                                        No additional change details available
                                      </p>
                                    </div>
                                  </div>
                                )}

                              </div>
                              
                              {/* Approval/Rejection Status - Full Width */}
                              {approval.approved_by && (
                                <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                                  <div className="flex items-center gap-2 p-3 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800">
                                    <Check className="w-4 h-4 text-green-600 dark:text-green-400" />
                                    <span className="text-sm text-green-700 dark:text-green-300">
                                      Approved by <span className="font-medium">{approval.approved_by.user_name}</span> • {dayjs(approval.approved_by.approved_at).format('MMM D, YYYY h:mm A')}
                                    </span>
                                  </div>
                                </div>
                              )}

                              {approval.rejected_by && (
                                <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                                  <div className="p-3 bg-red-50 dark:bg-red-900/20 rounded-lg border border-red-200 dark:border-red-800">
                                    <div className="flex items-start gap-2">
                                      <X className="w-4 h-4 text-red-600 dark:text-red-400 mt-0.5" />
                                      <div className="flex-1">
                                        <span className="text-sm text-red-700 dark:text-red-300">
                                          Rejected by <span className="font-medium">{approval.rejected_by.user_name}</span> • {dayjs(approval.rejected_by.rejected_at).format('MMM D, YYYY h:mm A')}
                                        </span>
                                        {approval.rejected_by.reason && (
                                          <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                                            <span className="font-medium">Reason:</span> {approval.rejected_by.reason}
                                          </p>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Reject Modal */}
      {rejectModalData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
          <div className="bg-white dark:bg-gray-900 rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold mb-4">Reject Requests</h3>
            <p className="text-gray-600 dark:text-gray-400 mb-4">
              You are about to reject {rejectModalData.ids.length} request{rejectModalData.ids.length !== 1 ? 's' : ''}.
            </p>
            <div className="mb-4">
              <label className="block text-sm font-medium mb-2">Reason (optional)</label>
              <textarea
                value={rejectModalData.reason}
                onChange={(e) => setRejectModalData({ ...rejectModalData, reason: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-red-500"
                rows={3}
                placeholder="Provide a reason for rejection..."
              />
            </div>
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => setRejectModalData(null)}
                className="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600"
              >
                Cancel
              </button>
              <button
                onClick={confirmBulkReject}
                disabled={processingIds.size > 0}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 flex items-center gap-2"
              >
                {processingIds.size > 0 ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <X className="w-4 h-4" />
                )}
                Reject
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}