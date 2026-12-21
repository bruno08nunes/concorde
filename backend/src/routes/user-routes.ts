import { Router } from "express";
import {
    getMe,
    getUserByUsername,
    loginController,
    registerController,
    searchUsersByUsername,
    updateUserController,
    deleteUserController,
} from "../controllers/user-controllers";
import { authMiddleware } from "../middlewares/auth-middleware";

const userRoutes = Router();

userRoutes.get("/auth/me", authMiddleware, getMe);
userRoutes.get("/user/:username", authMiddleware, getUserByUsername);
userRoutes.get("/users/:username", searchUsersByUsername);
userRoutes.post("/auth/login", loginController);
userRoutes.post("/auth/register", registerController);
userRoutes.put("/users", authMiddleware, updateUserController);
userRoutes.delete("/users", authMiddleware, deleteUserController);

export default userRoutes;
