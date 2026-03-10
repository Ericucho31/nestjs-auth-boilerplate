import { Role } from './role.entity';

export class User {
    id: string;
    email: string;
    username: string;
    password?: string; // hash
    firstName: string;
    lastName: string;
    isActive: boolean;
    isEmailVerified: boolean;
    passwordResetToken?: string;
    passwordResetExpires?: Date;

    roles: Role[];

    createdAt: Date;
    updatedAt: Date;
    deletedAt?: Date;
}
