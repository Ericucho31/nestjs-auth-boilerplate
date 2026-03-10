import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Permission } from '../../../core/entities/permission.entity';
import { IPermissionRepository } from '../../../core/interfaces/permission.repository.interface';
import { PermissionEntity } from '../entities/permission.typeorm-entity';

@Injectable()
export class TypeOrmPermissionRepository implements IPermissionRepository {
    constructor(
        @InjectRepository(PermissionEntity)
        private readonly repository: Repository<PermissionEntity>,
    ) { }

    async create(permission: Partial<Permission>): Promise<Permission> {
        const newPermission = this.repository.create(permission);
        return this.repository.save(newPermission);
    }

    async findById(id: string): Promise<Permission | null> {
        return this.repository.findOne({ where: { id } });
    }

    async findByName(name: string): Promise<Permission | null> {
        return this.repository.findOne({ where: { name } });
    }

    async findAll(): Promise<Permission[]> {
        return this.repository.find();
    }
}
