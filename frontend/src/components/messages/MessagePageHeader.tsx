import { LucideUserPlus2 } from "lucide-react";
import IconButton from "../IconButton";
import UserOnlineIcon from "../UserOnlineIcon";
import StartCallButtons from "./StartCallButtons";
import ProfilePicture from "../ProfilePicture";

interface MessagePageHeaderProps {
    username: string;
    profilePictureUrl?: string;
    isOnline?: boolean;
    conversationId?: number;
    isDeleted?: boolean;
}

export default function MessagePageHeader({
    username,
    profilePictureUrl,
    isOnline,
    conversationId,
    isDeleted
}: MessagePageHeaderProps) {
    return (
        <header className="flex items-center sm:p-3 px-1 py-2 justify-between flex-wrap-reverse">
            <span className="flex items-center sm:gap-4 gap-2">
                <div className="relative">
                    <ProfilePicture imgURL={profilePictureUrl ?? null} />
                    <UserOnlineIcon isOnline={isOnline} />
                </div>
                <div className="flex flex-col">
                    <span className="sm:text-xl text-sm flex-1">{username}</span>
                    <span className="text-xs text-gray-300">
                        {isOnline ? "Online" : "Offline"}
                    </span>
                </div>
            </span>
            {
                (!isDeleted) && (
                    <div className="flex sm:gap-3">
                        <StartCallButtons conversationId={conversationId!} user={{username, profilePictureUrl}} />
                        <IconButton>
                            <LucideUserPlus2 className="sm:size-6 size-5" />
                        </IconButton>
                    </div>
                )
            }
        </header>
    );
}
