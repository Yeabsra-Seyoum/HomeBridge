'use client';

import { useEffect, useState } from 'react';
import { useApiClient } from '@/providers/AuthProvider';
import { getAuthContent, type AuthContent } from '../api/auth-content';

// Photo-panel content. Decorative, so a failed request just leaves the panel
// with its photo-less gradient.
export function useAuthContent() {
  const api = useApiClient();
  const [content, setContent] = useState<AuthContent | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    getAuthContent(api, controller.signal)
      .then((result) => {
        if (result.success) setContent(result.data);
      })
      .catch(() => {});
    return () => controller.abort();
  }, [api]);

  return content;
}
