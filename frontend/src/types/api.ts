export type ApiErrorCode =
  | 'NETWORK'
  | 'SERVER'
  | 'UNAUTHENTICATED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'VALIDATION'
  | 'CONFLICT'
  | 'RATE_LIMITED'
  | 'UNKNOWN';

export type ApiError = {
  code: ApiErrorCode;
  status?: number;
  message: string;
  // Field messages from a 400 validation error, when the backend sends them.
  details?: string[];
};

export type ApiResponse<T> =
  { success: true; data: T } | { success: false; error: ApiError };
