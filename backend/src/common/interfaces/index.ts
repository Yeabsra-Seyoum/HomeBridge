import { Role } from '../enums/role.enum';

export interface ActiveUserData {
  id: string;
  email: string;
  role: Role;
  companyId?: string;
  jti?: string;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface ApiResponseEnvelope<T> {
  success: boolean;
  statusCode: number;
  data: T;
  timestamp: string;
  path?: string;
}
