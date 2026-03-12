'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function ReviewPage() {
  const router = useRouter();

  useEffect(() => {
    // Redirect to the unified approvals page
    router.replace('/approvals');
  }, [router]);

  return (
    <div className="flex items-center justify-center h-64">
      <p className="text-gray-600">Redirecting to approvals...</p>
    </div>
  );
}