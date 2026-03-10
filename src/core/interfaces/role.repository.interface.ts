import { Role } from '../entities/role.entity';

export interface IRoleRepository {
    create(role: Partial<Role>): Promise<Role>;
    findById(id: string): Promise<Role | null>;
    findByName(name: string): Promise<Role | null>;
    findAll(): Promise<Role[]>;
    update(id: string, role: Partial<Role>): Promise<Role>;
}
