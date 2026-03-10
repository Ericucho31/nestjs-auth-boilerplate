import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Role } from '../../../core/entities/role.entity';
import { IRoleRepository } from '../../../core/interfaces/role.repository.interface';
import { RoleEntity } from '../entities/role.typeorm-entity';

@Injectable()
export class TypeOrmRoleRepository implements IRoleRepository {
    constructor(
        @InjectRepository(RoleEntity)
        private readonly repository: Repository<RoleEntity>,
    ) { }

    async create(role: Partial<Role>): Promise<Role> {
        const newRole = this.repository.create(role);
        return this.repository.save(newRole);
    }

    async findById(id: string): Promise<Role | null> {
        return this.repository.findOne({
            where: { id },
            relations: ['permissions'],
        });
    }

    async findByName(name: string): Promise<Role | null> {
        return this.repository.findOne({
            where: { name },
            relations: ['permissions'],
        });
    }

    async findAll(): Promise<Role[]> {
        return this.repository.find({
            relations: ['permissions'],
        });
    }

    async update(id: string, role: Partial<Role>): Promise<Role> {
        await this.repository.update(id, role);
        const updatedRole = await this.findById(id);
        if (!updatedRole) throw new Error('Role not found after update');
        return updatedRole;
    }
}
