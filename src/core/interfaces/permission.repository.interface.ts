import { Permission } from '../entities/permission.entity';

export interface IPermissionRepository {
    create(permission: Partial<Permission>): Promise<Permission>;
    findById(id: string): Promise<Permission | null>;
    findByName(name: string): Promise<Permission | null>;
    findAll(): Promise<Permission[]>;
}
