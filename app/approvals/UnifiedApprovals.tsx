'use client';

import { useState, useEffect, useMemo, useCallback, memo } from 'react';
import { useToast } from '@/hooks/useToast';
import { triggerApprovalUpdate } from '@/lib/events/approvalEvents';
import { apiClient, handleApiResponse } from '@/lib/utils/api-client';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Check, 
  X, 
  Clock, 
  User, 
  Calendar, 
  FileText,
  AlertCircle,
  Loader2,
  CheckSquare,
  Square,
  Users,
  Hash,
  Languages,
  Trash2,
  FolderOpen,
  Search,
  Filter,
  ThumbsUp,
  ThumbsDown,
  RotateCcw,
  MessageSquare,
  Eye,
  Globe,
  ChevronDown,
  ChevronRight,
  CheckCircle,
} from 'lucide-react';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import customParseFormat from 'dayjs/plugin/customParseFormat';
import Select from '@/components/ui/Select';

dayjs.extend(relativeTime);
dayjs.extend(customParseFormat);

type TabType = 'all' | 'translation-reviews' | 'key-changes' | 'project-changes';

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

interface ReviewItem {
  id: string;
  keyPath: string;
  namespace: string;
  project: string;
  projectSlug: string;
  languageCode: string;
  language: string;
  flag: string;
  originalText: string;
  translatedText: string;
  previousText?: string;
  priority: 'low' | 'medium' | 'high';
  status: 'review' | 'approved' | 'rejected';
  submittedBy: string;
  submittedAt: string;
  comments: Array<Record<string, unknown>>;
}

const priorityColors = {
  low: 'text-green-600 bg-green-50',
  medium: 'text-yellow-600 bg-yellow-50',
  high: 'text-red-600 bg-red-50',
};

const statusColors = {
  review: 'text-yellow-600',
  approved: 'text-green-600',
  rejected: 'text-red-600',
};

export default function UnifiedApprovals() {
  const [activeTab, setActiveTab] = useState<TabType>('all');
  const [approvals, setApprovals] = useState<ApprovalRequest[]>([]);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingIds, setProcessingIds] = useState<Set<string>>(new Set());
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());
  const [filter, setFilter] = useState<'all' | 'pending'>('pending');
  const [viewMode, setViewMode] = useState<'as-approver' | 'my-requests'>('as-approver');
  const [rejectModalData, setRejectModalData] = useState<{ ids: string[], reason: string } | null>(null);
  const [selectedReviewItem, setSelectedReviewItem] = useState<string | null>(null);
  const [reviewComment, setReviewComment] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [dataLoaded, setDataLoaded] = useState(false);
  const toast = useToast();

  // Fetch approvals
  const fetchApprovals = async () => {
    try {
      const params = new URLSearchParams({
        filter,
        role: viewMode === 'as-approver' ? 'approver' : 'requester'
      });

      const response = await apiClient.get(`/api/approvals?${params.toString()}`);
      const data = await handleApiResponse(response);

      if (data.success && data.approvals) {
        setApprovals(data.approvals);
      } else {
        setApprovals([]);
      }
    } catch (error) {
      console.error('Error fetching approvals:', error);
      setApprovals([]);
    }
  };

  // Fetch reviews
  const fetchReviews = async () => {
    try {
      const params = new URLSearchParams();
      if (searchQuery) params.append('search', searchQuery);
      
      const response = await apiClient.get(`/api/reviews?${params.toString()}`);
      const result = await handleApiResponse(response);
      
      if (result.success && result.reviews) {
        setReviews(result.reviews);
      } else {
        setReviews([]);
      }
    } catch (error) {
      console.error('Error fetching reviews:', error);
      setReviews([]);
    }
  };

  // Initial data fetch
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      await Promise.all([fetchApprovals(), fetchReviews()]);
      setLoading(false);
      setDataLoaded(true);
    };
    fetchData();
  }, []); // Only run once on mount

  // Separate effect for filter and viewMode changes
  useEffect(() => {
    if (dataLoaded) {
      fetchApprovals();
    }
  }, [filter, viewMode]);

  // Separate effect for search query changes
  useEffect(() => {
    if (dataLoaded) {
      const debounceTimer = setTimeout(() => {
        fetchReviews();
      }, 300);
      return () => clearTimeout(debounceTimer);
    }
  }, [searchQuery]);

  // Filter data based on active tab
  const filteredApprovals = useMemo(() => {
    if (activeTab === 'all') {
      return approvals;
    }
    if (activeTab === 'translation-reviews') {
      return approvals.filter(a => a.type === 'update_translation');
    }
    if (activeTab === 'key-changes') {
      return approvals.filter(a => a.type === 'add_key' || a.type === 'delete_key');
    }
    if (activeTab === 'project-changes') {
      return approvals.filter(a => a.type === 'delete_project');
    }
    return approvals;
  }, [activeTab, approvals]);

  // Memoize the filtered reviews
  const filteredReviews = useMemo(() => {
    return reviews;
  }, [reviews]);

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
        await fetchApprovals();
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

  const handleReviewAction = async (action: 'approve' | 'reject' | 'request-changes', reviewId: string) => {
    try {
      const response = await apiClient.post('/api/reviews', {
        reviewId,
        action,
        comment: reviewComment
      });
      
      const data = await handleApiResponse(response);
      if (data.success) {
        toast.success(`Translation ${action === 'approve' ? 'approved' : action === 'reject' ? 'rejected' : 'sent for changes'}`);
        await fetchReviews();
        setSelectedReviewItem(null);
        setReviewComment('');
        triggerApprovalUpdate();
      }
    } catch (error) {
      console.error('Error processing review action:', error);
      toast.error('Failed to process review');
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

  const tabs = useMemo(() => [
    { id: 'all', label: 'All Pending', count: approvals.length + reviews.length },
    { id: 'translation-reviews', label: 'Translation Reviews', count: reviews.length },
    { id: 'key-changes', label: 'Key Changes', count: approvals.filter(a => a.type === 'add_key' || a.type === 'delete_key').length },
    { id: 'project-changes', label: 'Project Changes', count: approvals.filter(a => a.type === 'delete_project').length },
  ], [approvals, reviews]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-gray-500" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white dark:bg-gray-900 rounded-lg p-6 border border-gray-200 dark:border-gray-700">
        <h1 className="text-2xl font-bold mb-2">Approvals & Reviews</h1>
        <p className="text-gray-600 dark:text-gray-400">
          Review and manage all approval requests and translation reviews
        </p>

        {/* Tabs */}
        <div className="flex gap-1 mt-6 border-b border-gray-200 dark:border-gray-700">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => {
                if (activeTab !== tab.id) {
                  setActiveTab(tab.id as TabType);
                  // Clear selections when changing tabs
                  setSelectedIds(new Set());
                  setSelectedReviewItem(null);
                }
              }}
              className={`px-4 py-2 text-sm font-medium transition-colors relative ${
                activeTab === tab.id
                  ? 'text-black dark:text-white'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100'
              }`}
            >
              <span className="flex items-center gap-2">
                {tab.label}
                {tab.count > 0 && (
                  <span className={`px-2 py-0.5 text-xs rounded-full ${
                    activeTab === tab.id
                      ? 'bg-black dark:bg-white text-white dark:text-black'
                      : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
                  }`}>
                    {tab.count}
                  </span>
                )}
              </span>
              {activeTab === tab.id && (
                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-black dark:bg-white" />
              )}
            </button>
          ))}
        </div>

        {/* Filters and Actions */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab + viewMode + filter}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.1 }}
            className="flex items-center justify-between mt-4"
          >
            <div className="flex gap-2">
              {activeTab === 'translation-reviews' ? (
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search translations..."
                  className="pl-10 pr-4 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-black dark:focus:ring-white text-sm"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            ) : (
              <>
                <button
                  onClick={() => setViewMode('as-approver')}
                  className={`px-4 py-2 rounded-lg transition-colors ${
                    viewMode === 'as-approver'
                      ? 'bg-black dark:bg-white text-white dark:text-black'
                      : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400'
                  }`}
                >
                  As Approver
                </button>
                <button
                  onClick={() => setViewMode('my-requests')}
                  className={`px-4 py-2 rounded-lg transition-colors ${
                    viewMode === 'my-requests'
                      ? 'bg-black dark:bg-white text-white dark:text-black'
                      : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400'
                  }`}
                >
                  My Requests
                </button>
              </>
            )}
            
            <Select
              value={filter}
              onChange={(value) => setFilter(value as 'all' | 'pending')}
              options={[
                { value: "all", label: "All Status" },
                { value: "pending", label: "Pending Only" }
              ]}
              className="min-w-[140px]"
            />
          </div>

          {selectedIds.size > 0 && viewMode === 'as-approver' && (
            <div className="flex gap-2">
              <button
                onClick={handleBulkApprove}
                disabled={selectedIds.size === 0}
                className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                <Check className="w-4 h-4" />
                Approve Selected ({selectedIds.size})
              </button>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Content based on active tab */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.15 }}
          className="space-y-4"
        >
          {activeTab === 'translation-reviews' || activeTab === 'all' ? (
            // Show translation reviews
            filteredReviews.length > 0 ? (
            <div className="flex gap-6">
              <div className="flex-1 space-y-4">
                <AnimatePresence>
                  {filteredReviews.map((item) => (
                    <motion.div
                      key={item.id}
                      className={`bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg p-6 cursor-pointer hover:shadow-md transition-shadow ${
                        selectedReviewItem === item.id ? 'ring-2 ring-black dark:ring-white' : ''
                      }`}
                      onClick={() => setSelectedReviewItem(item.id)}
                    >
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex items-center gap-3">
                          <span className="text-xl">{item.flag}</span>
                          <div>
                            <h3 className="font-semibold">{item.keyPath}</h3>
                            <p className="text-sm text-gray-600 dark:text-gray-400">
                              {item.project} • {item.namespace}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${priorityColors[item.priority]}`}>
                            {item.priority}
                          </span>
                        </div>
                      </div>

                      <div className="space-y-3 mb-4">
                        <div>
                          <span className="text-xs font-medium text-gray-500 uppercase tracking-wide">
                            Original (English)
                          </span>
                          <p className="text-sm mt-1">{item.originalText}</p>
                        </div>
                        
                        <div>
                          <span className="text-xs font-medium text-gray-500 uppercase tracking-wide">
                            New Translation ({item.language})
                          </span>
                          <p className="text-sm mt-1 font-medium">{item.translatedText}</p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-xs text-gray-500">
                        <div className="flex items-center gap-4">
                          <div className="flex items-center gap-1">
                            <User className="h-3 w-3" />
                            <span>{item.submittedBy}</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            <span>{new Date(item.submittedAt).toLocaleDateString()}</span>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>

              {/* Review Panel */}
              <AnimatePresence>
                {selectedReviewItem && (
                  <motion.div className="w-96 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg p-6">
                    <div className="flex items-center justify-between mb-6">
                      <h3 className="text-lg font-semibold">Review Details</h3>
                      <button
                        onClick={() => setSelectedReviewItem(null)}
                        className="p-1 text-gray-500 hover:text-gray-700"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="space-y-6">
                      <div>
                        <label htmlFor="reviewComment" className="block text-sm font-medium mb-2">
                          Add Review Comment
                        </label>
                        <textarea
                          id="reviewComment"
                          rows={3}
                          className="w-full px-3 py-2 border border-gray-200 dark:border-gray-700 rounded-md focus:outline-none focus:ring-2 focus:ring-black dark:focus:ring-white"
                          value={reviewComment}
                          onChange={(e) => setReviewComment(e.target.value)}
                          placeholder="Add feedback for the translator..."
                        />
                      </div>

                      <div className="space-y-3">
                        <button
                          onClick={() => handleReviewAction('approve', selectedReviewItem)}
                          className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700"
                        >
                          <ThumbsUp className="h-4 w-4" />
                          Approve Translation
                        </button>
                        
                        <button
                          onClick={() => handleReviewAction('request-changes', selectedReviewItem)}
                          className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-yellow-600 text-white rounded-md hover:bg-yellow-700"
                        >
                          <RotateCcw className="h-4 w-4" />
                          Request Changes
                        </button>
                        
                        <button
                          onClick={() => handleReviewAction('reject', selectedReviewItem)}
                          className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700"
                        >
                          <ThumbsDown className="h-4 w-4" />
                          Reject Translation
                        </button>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ) : activeTab === 'translation-reviews' && (
            <div className="text-center py-12 bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700">
              <CheckCircle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium mb-2">No translations to review</h3>
              <p className="text-gray-600 dark:text-gray-400">
                All translations are up to date. Great work!
              </p>
            </div>
          )
        ) : null}

          {(activeTab !== 'translation-reviews') && filteredApprovals.length > 0 && (
            // Show other approval requests
            filteredApprovals.map((approval) => (
            <div
              key={approval.id}
              className="bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700 p-4"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-start gap-3">
                  {viewMode === 'as-approver' && approval.can_approve && approval.status === 'pending' && (
                    <button
                      onClick={() => {
                        setSelectedIds(prev => {
                          const next = new Set(prev);
                          if (next.has(approval.id)) {
                            next.delete(approval.id);
                          } else {
                            next.add(approval.id);
                          }
                          return next;
                        });
                      }}
                      className="mt-1"
                    >
                      {selectedIds.has(approval.id) ? (
                        <CheckSquare className="w-5 h-5 text-black dark:text-white" />
                      ) : (
                        <Square className="w-5 h-5 text-gray-400" />
                      )}
                    </button>
                  )}
                  
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      {getTypeIcon(approval.type)}
                      <span className="font-medium">{getTypeLabel(approval.type)}</span>
                      {approval.status === 'pending' && (
                        <span className="px-2 py-0.5 text-xs bg-yellow-100 text-yellow-800 rounded-full">
                          Pending
                        </span>
                      )}
                      {approval.status === 'approved' && (
                        <span className="px-2 py-0.5 text-xs bg-green-100 text-green-800 rounded-full">
                          Approved
                        </span>
                      )}
                      {approval.status === 'rejected' && (
                        <span className="px-2 py-0.5 text-xs bg-red-100 text-red-800 rounded-full">
                          Rejected
                        </span>
                      )}
                    </div>

                    <div className="text-sm text-gray-600 dark:text-gray-400 space-y-1">
                      <div>Project: <span className="font-medium">{approval.project.name}</span></div>
                      {approval.key && (
                        <div>Key: <code className="text-xs bg-gray-100 dark:bg-gray-800 px-1 py-0.5 rounded">{approval.key.key}</code></div>
                      )}
                      {approval.translation && (
                        <div className="mt-2 space-y-1">
                          <div>Language: <span className="font-medium">{approval.translation.language}</span></div>
                          {approval.translation.current_value && (
                            <div>Current: <span className="text-gray-500">{approval.translation.current_value}</span></div>
                          )}
                          <div>New: <span className="font-medium">{approval.translation.new_value}</span></div>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-4 mt-3 text-xs text-gray-500">
                      <div className="flex items-center gap-1">
                        <User className="w-3 h-3" />
                        <span>{approval.requested_by.user_name}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        <span>
                          {(() => {
                            if (!approval.created_at) return 'Just now';
                            const date = dayjs(approval.created_at);
                            // Check if the date is valid
                            if (!date.isValid()) {
                              console.warn('Invalid date for approval:', approval.id, approval.created_at);
                              return 'Recently';
                            }
                            return date.fromNow();
                          })()}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))
        )}

          {activeTab !== 'translation-reviews' && activeTab !== 'all' && filteredApprovals.length === 0 && (
          <div className="text-center py-12 bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700">
            <CheckCircle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium mb-2">No pending approvals</h3>
            <p className="text-gray-600 dark:text-gray-400">
              All {activeTab === 'key-changes' ? 'key changes' : 'project changes'} have been processed.
            </p>
          </div>
        )}

          {activeTab === 'all' && filteredApprovals.length === 0 && filteredReviews.length === 0 && (
          <div className="text-center py-12 bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700">
            <CheckCircle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium mb-2">All caught up!</h3>
            <p className="text-gray-600 dark:text-gray-400">
              No pending approvals or reviews at this time.
            </p>
          </div>
        )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}