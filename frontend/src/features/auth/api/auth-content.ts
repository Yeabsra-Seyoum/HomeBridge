import type { ApiClient } from '@/lib/api-client';

// Marketing content for the photo panels on the sign-up and login screens,
// served by the mock backend (GET /content/auth).

export type AuthContent = {
  register: {
    imageUrl: string;
    headline: string;
    trustPoints: { icon: string; text: string }[];
    testimonial: {
      quote: string;
      name: string;
      initials: string;
      detail: string;
    };
  };
  login: {
    imageUrl: string;
    headline: string;
    contextCard: {
      name: string;
      initials: string;
      event: string;
      when: string;
    };
  };
};

export const getAuthContent = (api: ApiClient, signal?: AbortSignal) =>
  api.get<AuthContent>('/content/auth', { signal });
