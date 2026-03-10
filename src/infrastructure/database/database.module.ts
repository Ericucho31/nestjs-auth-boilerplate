import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
    PERMISSION_REPOSITORY_TOKEN,
    ROLE_REPOSITORY_TOKEN,
    USER_REPOSITORY_TOKEN,
} from '../../core/constants/repository.tokens';
import { PermissionEntity } from './entities/permission.typeorm-entity';
import { RoleEntity } from './entities/role.typeorm-entity';
import { UserEntity } from './entities/user.typeorm-entity';
import { TypeOrmPermissionRepository } from './repositories/permission.repository';
import { TypeOrmRoleRepository } from './repositories/role.repository';
import { TypeOrmUserRepository } from './repositories/user.repository';

const repositories = [
    {
        provide: USER_REPOSITORY_TOKEN,
        useClass: TypeOrmUserRepository,
    },
    {
        provide: ROLE_REPOSITORY_TOKEN,
        useClass: TypeOrmRoleRepository,
    },
    {
        provide: PERMISSION_REPOSITORY_TOKEN,
        useClass: TypeOrmPermissionRepository,
    },
];

@Module({
    imports: [TypeOrmModule.forFeature([UserEntity, RoleEntity, PermissionEntity])],
    providers: [...repositories],
    exports: [TypeOrmModule, ...repositories],
})
export class DatabaseModule { }
