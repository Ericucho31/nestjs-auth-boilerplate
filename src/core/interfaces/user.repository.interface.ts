import { User } from '../entities/user.entity';

export interface IUserRepository {
    create(user: Partial<User>): Promise<User>;
    findById(id: string): Promise<User | null>;
    findByEmail(email: string): Promise<User | null>;
    findByUsername(username: string): Promise<User | null>;
    findByResetToken(token: string): Promise<User | null>;
    findAll(skip?: number, take?: number): Promise<[User[], number]>;
    update(id: string, user: Partial<User>): Promise<User>;
    delete(id: string): Promise<void>;
}
