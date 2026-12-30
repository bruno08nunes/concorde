import { NextFunction, Request, Response } from "express";
import { uploadFiles } from "../lib/multer";
import { MulterError } from "multer";

export default function uploadMiddleware(
    req: Request,
    res: Response,
    next: NextFunction,
) {
    uploadFiles.array("files")(req, res, (err) => {
        if (err) {
            if (err instanceof MulterError) {
                if (
                    err.code === "LIMIT_FILE_COUNT" ||
                    err.code === "LIMIT_UNEXPECTED_FILE"
                ) {
                    return res.status(400).json({
                        success: false,
                        message: "Quantidade de arquivos excedida.",
                    });
                }
            }

            return res.status(400).json({
                success: false,
                message: "Erro ao fazer upload de arquivos.",
            });
        }

        next();
    });
}