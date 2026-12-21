import { IUserRepository } from "../repositories/user-repository";
import {
    UserCreateInput,
    UserUpdateInput,
} from "../../generated/prisma/models";
import { comparePassword, hashPassword } from "../utils/crypto";
import {
    InvalidCredentialsError,
    NotFound,
    UserAlreadyExistsError,
} from "../utils/errors/error";
import { usersOnline } from "../socket";

export class UserService {
    constructor(private userRepository: IUserRepository) {}

    async getUserById(id: number) {
        const user = await this.userRepository.findById(id);

        if (!user) {
            throw new NotFound("Usuário não encontrado.");
        }

        const { password, ...safeUser } = user;

        return safeUser;
    }

    async getUserByUsername(username: string, userId: number) {
        const user = await this.userRepository.findByUsername(username, userId);

        return {
            ...user,
            isOnline: usersOnline.has(user?.id!),
        };
    }

    async searchUsersByUsername(username: string) {
        return this.userRepository.searchUsersByUsername(username);
    }

    async login(email: string, password: string) {
        const user = await this.userRepository.findByEmail(email);

        if (!user) {
            throw new InvalidCredentialsError();
        }

        const isPasswordCorrect = await comparePassword(
            password,
            user.password,
        );

        if (!isPasswordCorrect) {
            throw new InvalidCredentialsError();
        }

        return user;
    }

    async createUser({ username, email, password }: UserCreateInput) {
        const existingUserWithEmail =
            await this.userRepository.findByEmail(email);

        if (existingUserWithEmail) {
            throw new UserAlreadyExistsError("email");
        }

        const existingUserWithUsername =
            await this.userRepository.findByUsername(username);

        if (existingUserWithUsername) {
            throw new UserAlreadyExistsError("nome de usuário");
        }

        const hashedPassword = await hashPassword(password);

        return this.userRepository.create({
            username,
            email,
            password: hashedPassword,
        });
    }

    async updateUser(
        id: number,
        {
            username,
            email,
            password,
            newPassword,
            profilePictureId,
        }: {
            username?: string;
            email?: string;
            password?: string;
            newPassword?: string;
            profilePictureId?: number;
        },
    ) {
        const user = await this.userRepository.findById(id);

        if (!user) {
            throw new NotFound("Usuário não encontrado!");
        }

        if (email && email !== user.email) {
            const existingUserWithEmail =
                await this.userRepository.findByEmail(email);

            if (existingUserWithEmail && existingUserWithEmail.id !== id) {
                throw new UserAlreadyExistsError("email");
            }
        }

        if (username && username !== user.username) {
            const existingUserWithUsername =
                await this.userRepository.findByUsername(username);

            if (
                existingUserWithUsername &&
                existingUserWithUsername.id !== id
            ) {
                throw new UserAlreadyExistsError("nome de usuário");
            }
        }

        let hashedPassword = user.password!;

        if (newPassword) {
            if (
                !password ||
                !(await comparePassword(password, hashedPassword))
            ) {
                throw new InvalidCredentialsError();
            }

            hashedPassword = await hashPassword(newPassword);
        }

        return this.userRepository.update(id, {
            username: username ?? user.username,
            email: email ?? user.email,
            password: hashedPassword,
            profilePicture: profilePictureId
                ? { connect: { id: profilePictureId } }
                : undefined,
        });
    }

    async deleteUser(id: number) {
        const user = await this.userRepository.findById(id);

        if (!user) {
            throw new NotFound("Usuário não encontrado!");
        }

        await this.userRepository.delete(id);

        usersOnline.delete(id);
    }
}
