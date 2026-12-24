import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { register as registerAPI } from "../api/auth";
import Input from "../components/form/Input";
import { useAuthStore } from "../stores/authStore";
import { Link, useNavigate } from "react-router-dom";
import { toast, Toaster } from "sonner";
import useTitle from "../hooks/useTitle";

function Register() {
    const login = useAuthStore((state) => state.login);
    const navigate = useNavigate();

    const mutation = useMutation({
        mutationFn: registerAPI,
        onSuccess(data) {
            login(data.data, data.token);
            navigate("/");
        },
        onError(err) {
            toast(err.message, {
                style: { color: "red" },
                position: "top-center",
            });
        },
    });

    const schema = z.object({
        username: z
            .string()
            .min(3, "Seu nome de usuário deve ter no mínimo 3 caracteres")
            .max(20, "Tamanho máximo de nome excedido (20)")
            .regex(
                /^[a-zA-Z0-9_]+$/,
                "Seu nome deve conter apenas letras, números ou underlines (_)",
            ),
        email: z.email("Insira um email válido"),
        password: z
            .string()
            .min(6, "A senha deve ter ao menos 6 caracteres")
            .max(20, "A senha deve ter ao máximo 20 caracteres"),
    });

    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm<z.infer<typeof schema>>({
        resolver: zodResolver(schema),
    });

    useTitle("Cadastro");

    return (
        <div className="min-h-svh flex flex-col justify-center items-center gap-4 text-white">
            <form
                onSubmit={handleSubmit((data) => mutation.mutate(data))}
                className="flex flex-col sm:p-8 px-8 gap-4 w-full max-w-100 border-indigo-600 sm:border-4 rounded-2xl"
            >
                <h2 className="sm:text-4xl text-2xl text-center text-shadow-indigo-600 text-shadow-lg">
                    Cadastro
                </h2>
                <Input
                    type="text"
                    id="username"
                    {...register("username")}
                    label="Nome de usuário:"
                    placeholder="Nome de usuário"
                    autoFocus
                    errorMessage={errors.username?.message}
                    required
                    maxLength={20}
                    autoComplete="username"
                />
                <Input
                    type="email"
                    id="email"
                    {...register("email")}
                    label="Email:"
                    placeholder="Email"
                    errorMessage={errors.email?.message}
                    autoComplete="email"
                />
                <Input
                    type="password"
                    id="password"
                    {...register("password")}
                    label="Senha:"
                    placeholder="Senha"
                    errorMessage={errors.password?.message}
                    maxLength={20}
                    autoComplete="new-password"
                />

                <button
                    type="submit"
                    disabled={mutation.isPending}
                    className="border-4 border-indigo-600 p-2 rounded-2xl text-lg cursor-pointer hover:bg-indigo-600 focus:bg-indigo-600 duration-[.4s]"
                >
                    {mutation.isPending ? "Entrando" : "Entrar"}
                </button>
            </form>
            <p>Já tem uma conta? <Link to={"/login"} className="bg-indigo-600 px-1 rounded-md underline hover:no-underline">Faça login</Link></p>
            <Toaster />
        </div>
    );
}

export default Register;
