import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../../../core/entities/user.entity';
import { IUserRepository } from '../../../core/interfaces/user.repository.interface';
import { UserEntity } from '../entities/user.typeorm-entity';

@Injectable()
export class TypeOrmUserRepository implements IUserRepository {
    constructor(
        @InjectRepository(UserEntity)
        private readonly repository: Repository<UserEntity>,
    ) { }

    async create(user: Partial<User>): Promise<User> {
        const newUser = this.repository.create(user);
        return this.repository.save(newUser);
    }

    async findById(id: string): Promise<User | null> {
        return this.repository.findOne({
            where: { id },
            relations: ['roles', 'roles.permissions'],
        });
    }

    async findByEmail(email: string): Promise<User | null> {
        return this.repository.findOne({
            where: { email },
            relations: ['roles', 'roles.permissions'],
            select: ['id', 'email', 'username', 'password', 'firstName', 'lastName', 'isActive', 'isEmailVerified', 'createdAt', 'updatedAt']
        });
    }

    async findByUsername(username: string): Promise<User | null> {
        return this.repository.findOne({
            where: { username },
            relations: ['roles', 'roles.permissions'],
        });
    }

    async findByResetToken(token: string): Promise<User | null> {
        return this.repository.findOne({
            where: { passwordResetToken: token },
            select: ['id', 'email', 'passwordResetToken', 'passwordResetExpires']
        });
    }

    async findAll(skip: number = 0, take: number = 10): Promise<[User[], number]> {
        return this.repository.findAndCount({
            skip,
            take,
            relations: ['roles'],
        });
    }

    async update(id: string, user: Partial<User>): Promise<User> {
        await this.repository.update(id, user);
        const updatedUser = await this.findById(id);
        if (!updatedUser) throw new Error('User not found after update');
        return updatedUser;
    }

    async delete(id: string): Promise<void> {
        await this.repository.softDelete(id);
    }
}
