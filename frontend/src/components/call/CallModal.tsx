import { Mic, MicOff, PhoneOff, ScreenShare, ScreenShareOff, Video, VideoOff } from "lucide-react";
import { useWebRTCContext } from "../../contexts/WebRTCContext";
import CallVideo from "./CallVideo";
import CallButton from "./CallButton";
import ReceivingCall from "./ReceivingCall";
import Calling from "./Calling";
import { useAuthStore } from "../../stores/authStore";
import { useEffect, useRef } from "react";

export default function CallModal() {
    const {
        callStatus,
        endCall,
        localStream,
        remoteStream,
        screenStream,

        otherUserData,

        isMuted,
        isRemoteMuted,
        toggleMicrophone,

        isCameraEnabled,
        isRemoteCameraEnabled,
        toggleCamera,

        isScreenSharing,
        isRemoteScreenSharing,
        toggleScreenShare
    } = useWebRTCContext();

    const { user: userData } = useAuthStore();

    const audioRef = useRef<HTMLAudioElement | null>(null);

    useEffect(() => {
        if (!["calling", "receiving"].includes(callStatus)) {
            if (!audioRef.current?.paused) {
                audioRef.current?.pause();
            }

            return;
        }

        if (!audioRef.current) {
            audioRef.current = new Audio(
                "http://localhost:5173/call-sound.mp3",
            );
            audioRef.current.volume = 0.5;
            audioRef.current.loop = true;
        }

        audioRef.current.play();
    }, [callStatus]);

    console.log(isRemoteCameraEnabled);

    return (
        <div
            className={
                "fixed inset-0 bg-[#00000088] z-10" +
                (callStatus === "idle" ? " hidden" : "")
            }
        >
            {callStatus === "receiving" && <ReceivingCall />}

            {callStatus === "calling" && <Calling />}

            {callStatus === "connected" && (
                <div className="flex flex-col h-full justify-center gap-5">
                    <div className="flex justify-center gap-4">
                        <CallVideo
                            stream={remoteStream}
                            muted={isRemoteMuted}
                            user={{ username: otherUserData?.username ?? "" }}
                            isCameraEnabled={isRemoteCameraEnabled || isRemoteScreenSharing}
                        />
                        <CallVideo
                            stream={isScreenSharing ? screenStream : localStream}
                            muted={isMuted}
                            isLocal
                            user={{ username: userData?.username ?? "Você" }}
                            isCameraEnabled={isScreenSharing ||  isCameraEnabled}
                        />
                    </div>

                    <div className="flex justify-center">
                        <div className="bg-slate-700 rounded-2xl p-2 flex gap-4">
                            <CallButton
                                onClick={toggleMicrophone}
                                activeElement={<Mic />}
                                inactiveElement={<MicOff />}
                                isActive={!isMuted}
                            />
                            <span className="border"></span>
                            <CallButton
                                onClick={toggleScreenShare}
                                activeElement={<ScreenShareOff />}
                                inactiveElement={<ScreenShare />}
                                isActive={isScreenSharing}
                            />
                            <span className="border"></span>
                            <CallButton
                                onClick={toggleCamera}
                                activeElement={<Video />}
                                inactiveElement={<VideoOff />}
                                isActive={isCameraEnabled}
                            />
                            <span className="border"></span>
                            <CallButton onClick={endCall}>
                                <PhoneOff />
                            </CallButton>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
