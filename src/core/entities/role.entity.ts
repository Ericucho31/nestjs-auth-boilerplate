import { Permission } from './permission.entity';

export class Role {
    id: string;
    name: string; // e.g. SUPER_ADMIN, ADMIN, USER
    description?: string;
    isActive: boolean;
    permissions: Permission[];
}
