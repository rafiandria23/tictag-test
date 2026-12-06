import { FastifyRequest } from 'fastify';

import { UserRole } from '../user/user.constant';

export interface AuthUser {
  id: string;
  role: UserRole;
}

export interface AuthRequest extends FastifyRequest {
  user: AuthUser;
}
