import { Role } from '@prisma/client';
import { RoleName } from '../enums/role-name.enum';

export const ROLE_REPOSITORY_TOKEN = Symbol('IRoleRepository');

/**
 * Contrato para o repositório de roles.
 * Define os métodos específicos que a camada de aplicação pode usar.
 */
export interface IRoleRepository {
  findByName(name: RoleName): Promise<Role | null>;
}
