import { PhoneCall, Video } from "lucide-react";
import IconButton from "../IconButton";
import { useWebRTCContext } from "../../contexts/WebRTCContext";

export default function StartCallButtons({
    conversationId,
    user,
}: {
    conversationId: number;
    user: { username: string; profilePictureUrl: string | undefined };
}) {
    const { startCall, setCalledUser, setOtherUserData } = useWebRTCContext();

    return (
        <>
            <IconButton
                onClick={() => {
                    setCalledUser(user);
                    setOtherUserData(user);
                    startCall(conversationId, false);
                }}
            >
                <PhoneCall className="sm:size-6 size-5" />
            </IconButton>
            <IconButton
                onClick={() => {
                    setCalledUser(user);
                    startCall(conversationId, true);
                }}
            >
                <Video className="sm:size-6 size-5" />
            </IconButton>
        </>
    );
}
