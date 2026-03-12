// Custom event system for approval updates
export const APPROVAL_UPDATE_EVENT = 'approval-update';

export function triggerApprovalUpdate() {
  window.dispatchEvent(new CustomEvent(APPROVAL_UPDATE_EVENT));
}

export function onApprovalUpdate(callback: () => void) {
  window.addEventListener(APPROVAL_UPDATE_EVENT, callback);
  
  // Return cleanup function
  return () => {
    window.removeEventListener(APPROVAL_UPDATE_EVENT, callback);
  };
}