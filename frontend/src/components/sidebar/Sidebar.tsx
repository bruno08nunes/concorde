import { Bell, Settings, X } from "lucide-react";
import IconLink from "../IconLink";
import FriendList from "./FriendList";
import { useState, type Dispatch, type SetStateAction } from "react";
import UserList from "./UserList";
import SidebarHeader from "./SidebarHeader";
import { useAuthStore } from "../../stores/authStore";
import { useQuery } from "@tanstack/react-query";
import { getMe } from "../../api/auth";
import { useNavigate } from "react-router-dom";
import ProfilePicture from "../ProfilePicture";
import IconButton from "../IconButton";

interface SidebarProps {
    isActive: boolean;
    setIsActive: Dispatch<SetStateAction<boolean>>;
}

export default function Sidebar({ isActive, setIsActive }: SidebarProps) {
    const [search, setSearch] = useState("");
    const [isFriendListActive, setIsFriendListActive] = useState(true);

    const { token, logout } = useAuthStore();
    const { data: userData, error } = useQuery({
        queryKey: ["me"],
        queryFn: () => getMe(token!),
        retry: 0,
    });

    const navigate = useNavigate();
    if (error?.message === "Token inválido.") {
        logout();
        navigate("/login", { replace: true });
    }

    return (
        <aside className={"bg-slate-800 rounded-lg p-4 sm:flex flex-col sm:gap-4 gap-2 sm:static inset-0 z-10 " + (isActive ? "flex fixed" : "hidden")}>
            <div className="sm:hidden flex items-center justify-between">
                <IconButton onClick={() => setIsActive(false)}>
                    <X />
                </IconButton>
                <span className="text-lg">Conversas</span>
                <span></span>
                <span></span>
            </div>
            <SidebarHeader
                setSearch={setSearch}
                setIsFriendListActive={setIsFriendListActive}
                isFriendListActive={isFriendListActive}
            />
            <hr />
            <h2 className="sm:text-xl text-center">
                {isFriendListActive ? "Amigos" : "Usuários"}
            </h2>
            {isFriendListActive ? (
                <FriendList search={search} />
            ) : (
                <UserList username={search} />
            )}
            <hr />
            <div className="flex sm:items-center justify-between gap-4 p-1">
                <ProfilePicture imgURL={userData && userData.profilePicture?.url || null} />
                <span className="text-xl flex-1 md:block hidden">{userData?.username}</span>
                <div className="flex gap-4">
                    <IconLink to="/notificacoes">
                        <Bell />
                    </IconLink>
                    <IconLink to="/configuracoes">
                        <Settings />
                    </IconLink>
                </div>
            </div>
        </aside>
    );
}
