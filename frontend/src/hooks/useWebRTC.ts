import { useRef, useState } from "react";
import {
    emitAnswer,
    emitCamera,
    emitIceCandidate,
    emitMute,
    emitOffer,
    emitScreenShare,
    endCallSocket,
    rejectCallSocket,
} from "../lib/socket";
import { useSocketEvent } from "./useSocketEvent";
import { toast } from "sonner";

type CallStatus = "idle" | "calling" | "receiving" | "connected";

interface IncomingCall {
    callerId: number;
    offer: RTCSessionDescriptionInit;
    isVideoCall?: boolean;
    callerName?: string;
    callerPicture?: { url: string } | null;
}

export function useWebRTC() {
    const peerConnectionRef = useRef<RTCPeerConnection | null>(null);

    const localStreamRef = useRef<MediaStream | null>(null);
    const remoteStreamRef = useRef<MediaStream | null>(null);
    const screenStreamRef = useRef<MediaStream | null>(null);

    const [localStream, setLocalStream] = useState<MediaStream | null>(null);
    const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
    const [screenStream, setScreenStream] = useState<MediaStream | null>(null);

    const pendingCandidatesRef = useRef<RTCIceCandidateInit[]>([]);

    const [callStatus, setCallStatus] = useState<CallStatus>("idle");

    const [isMuted, setIsMuted] = useState(false);
    const [isRemoteMuted, setIsRemoteMuted] = useState(false);

    const [isCameraEnabled, setIsCameraEnabled] = useState(false);
    const [isRemoteCameraEnabled, setIsRemoteCameraEnabled] = useState(false);

    const [isScreenSharing, setIsScreenSharing] = useState(false);
    const [isRemoteScreenSharing, setIsRemoteScreenSharing] = useState(false);

    const [incomingCall, setIncomingCall] = useState<IncomingCall | null>(null);

    const [calledUser, setCalledUser] = useState<{
        username: string;
        profilePictureUrl: string | undefined;
    } | null>(null);

    const [otherUserId, setOtherUserId] = useState<number | null>(null);

    const [otherUserData, setOtherUserData] = useState<{
        username: string;
        profilePictureUrl?: string;
    } | null>(null);

    const callStatusRef = useRef<CallStatus>("idle");

    function changeCallStatus(status: CallStatus) {
        callStatusRef.current = status;
        setCallStatus(status);
    }

    async function createPeerConnection(userId: number) {
        const peerConnection = new RTCPeerConnection({
            iceServers: [
                {
                    urls: "stun:stun.l.google.com:19302",
                },
            ],
        });

        peerConnection.onicecandidate = (event) => {
            if (!event.candidate) return;

            emitIceCandidate({
                receiverId: userId,
                candidate: event.candidate,
            });
        };

        peerConnection.ontrack = (event) => {
            const [stream] = event.streams;

            if (!stream) return;

            remoteStreamRef.current = stream;
            setRemoteStream(stream);
        };

        peerConnection.onconnectionstatechange = () => {
            if (peerConnection.connectionState === "connected") {
                changeCallStatus("connected");
            }

            if (
                peerConnection.connectionState === "failed" ||
                peerConnection.connectionState === "disconnected" ||
                peerConnection.connectionState === "closed"
            ) {
                changeCallStatus("idle");
            }
        };

        if (localStreamRef.current) {
            localStreamRef.current.getTracks().forEach((track) => {
                peerConnection.addTrack(track, localStreamRef.current!);
            });
        }

        peerConnectionRef.current = peerConnection;

        return peerConnection;
    }

    async function createLocalStream(hasVideo: boolean) {
        const stream = await navigator.mediaDevices.getUserMedia({
            audio: true,
            video: hasVideo,
        });

        localStreamRef.current = stream;
        setLocalStream(stream);

        setIsMuted(false);
        setIsCameraEnabled(hasVideo);

        return stream;
    }

    async function startLocalStream(hasVideo: boolean) {
        if (localStreamRef.current) {
            return localStreamRef.current;
        }

        return createLocalStream(hasVideo);
    }

    async function renegotiate() {
        const peerConnection = peerConnectionRef.current;

        if (!peerConnection || !otherUserId) return;

        const offer = await peerConnection.createOffer();

        await peerConnection.setLocalDescription(offer);

        emitOffer({
            receiverId: otherUserId,
            offer,
        });
    }

    async function startCall(userId: number, hasVideo: boolean) {
        try {
            await startLocalStream(hasVideo);
            setIsRemoteCameraEnabled(hasVideo);
        } catch {
            toast.error(
                `Você precisa habilitar seu microfone ${hasVideo ? "e sua câmera " : ""}para fazer uma ligação.`,
                {
                    style: { color: "red" },
                    position: "top-center",
                },
            );
            return;
        }

        setOtherUserId(userId);
        changeCallStatus("calling");

        const peerConnection = await createPeerConnection(userId);

        const offer = await peerConnection.createOffer();

        await peerConnection.setLocalDescription(offer);

        emitOffer({
            receiverId: userId,
            offer,
            isVideoCall: hasVideo,
        });
    }

    async function acceptCall() {
        if (!incomingCall) return;

        const { callerId, offer, callerName, callerPicture, isVideoCall } =
            incomingCall;

        try {
            await startLocalStream(isVideoCall ?? false);
        } catch {
            toast.error(
                `Você precisa habilitar seu microfone ${isVideoCall ? "e sua câmera " : ""}para fazer uma ligação.`,
                {
                    style: { color: "red" },
                    position: "top-center",
                },
            );
            return;
        }

        setOtherUserId(callerId);

        setOtherUserData({
            username: callerName || "",
            profilePictureUrl: callerPicture?.url,
        });

        setIncomingCall(null);

        setIsRemoteCameraEnabled(isVideoCall ?? false);

        const peerConnection = await createPeerConnection(callerId);

        await peerConnection.setRemoteDescription(offer);

        for (const candidate of pendingCandidatesRef.current) {
            await peerConnection.addIceCandidate(candidate);
        }

        pendingCandidatesRef.current = [];

        const answer = await peerConnection.createAnswer();

        await peerConnection.setLocalDescription(answer);

        emitAnswer({
            receiverId: callerId,
            answer,
        });
    }

    async function rejectCall() {
        if (!incomingCall) return;

        rejectCallSocket({
            receiverId: incomingCall.callerId,
        });

        setIncomingCall(null);
        changeCallStatus("idle");
    }

    async function toggleMicrophone() {
        const stream = localStreamRef.current;

        if (!stream) return;

        const audioTracks = stream.getAudioTracks();

        audioTracks.forEach((track) => {
            track.enabled = !track.enabled;
        });

        const muted = audioTracks.some((track) => !track.enabled);

        setIsMuted(muted);

        if (otherUserId) {
            emitMute({
                muted,
                receiverId: otherUserId,
            });
        }
    }

    async function toggleCamera() {
        const stream = localStreamRef.current;
        const peerConnection = peerConnectionRef.current;

        if (!stream || !peerConnection) return;

        // Não altera a câmera enquanto a tela estiver sendo transmitida.
        if (screenStreamRef.current) return;

        const videoTracks = stream.getVideoTracks();

        if (videoTracks.length === 0) {
            const cameraStream = await navigator.mediaDevices.getUserMedia({
                video: true,
            });

            const videoTrack = cameraStream.getVideoTracks()[0];

            if (!videoTrack) return;

            stream.addTrack(videoTrack);

            peerConnection.addTrack(videoTrack, stream);

            setLocalStream(stream);
            setIsCameraEnabled(true);

            if (otherUserId) {
                emitCamera({
                    enabled: true,
                    receiverId: otherUserId,
                });
            }

            await renegotiate();

            return;
        }

        videoTracks.forEach((track) => {
            track.enabled = !track.enabled;
        });

        const enabled = videoTracks.some((track) => track.enabled);

        setIsCameraEnabled(enabled);

        if (otherUserId) {
            emitCamera({
                enabled,
                receiverId: otherUserId,
            });
        }
    }

    // Inicia a transmissão de tela.
    async function startScreenShare() {
        const peerConnection = peerConnectionRef.current;

        if (!peerConnection || !otherUserId) return;

        if (screenStreamRef.current) return;

        try {
            const stream = await navigator.mediaDevices.getDisplayMedia({
                video: true,
                audio: false,
            });

            const screenTrack = stream.getVideoTracks()[0];

            if (!screenTrack) {
                stream.getTracks().forEach((track) => track.stop());
                return;
            }

            // Procura o transmissor de vídeo já existente.
            let videoSender = peerConnection
                .getSenders()
                .find((sender) => sender.track?.kind === "video");

            if (videoSender) {
                // Substitui a câmera pela tela sem criar outra conexão.
                await videoSender.replaceTrack(screenTrack);
            } else {
                // Caso a chamada tenha começado sem câmera.
                videoSender = peerConnection.addTrack(screenTrack, stream);

                await renegotiate();
            }

            screenStreamRef.current = stream;
            setScreenStream(stream);
            setIsScreenSharing(true);

            emitScreenShare({
                enabled: true,
                receiverId: otherUserId,
            });

            // O navegador pode encerrar a captura pelo botão nativo.
            screenTrack.onended = () => {
                stopScreenShare();
            };
        } catch (error) {
            console.error("Erro ao compartilhar tela:", error);
        }
    }

    // Encerra a transmissão e restaura a câmera.
    async function stopScreenShare() {
        const peerConnection = peerConnectionRef.current;
        const screenStream = screenStreamRef.current;

        if (!screenStream) return;

        const screenTrack = screenStream.getVideoTracks()[0];

        if (screenTrack) {
            screenTrack.onended = null;
        }

        screenStream.getTracks().forEach((track) => {
            track.stop();
        });

        screenStreamRef.current = null;

        setScreenStream(null);
        setIsScreenSharing(false);

        if (peerConnection) {
            const videoSender = peerConnection
                .getSenders()
                .find((sender) => sender.track?.kind === "video");

            const cameraTrack = localStreamRef.current?.getVideoTracks()[0];

            if (videoSender) {
                await videoSender.replaceTrack(cameraTrack ?? null);
            }
        }

        if (otherUserId) {
            emitScreenShare({
                enabled: false,
                receiverId: otherUserId,
            });
        }
    }

    // Alterna entre iniciar e parar o compartilhamento.
    async function toggleScreenShare() {
        if (screenStreamRef.current) {
            await stopScreenShare();
        } else {
            await startScreenShare();
        }
    }

    async function endCall() {
        if (otherUserId) {
            endCallSocket({
                receiverId: otherUserId,
            });
        }

        // Encerra a transmissão de tela.
        screenStreamRef.current?.getTracks().forEach((track) => {
            track.stop();
        });

        screenStreamRef.current = null;

        // Fecha a conexão WebRTC.
        peerConnectionRef.current?.close();
        peerConnectionRef.current = null;

        pendingCandidatesRef.current = [];

        // Encerra os dispositivos locais e remotos.
        localStreamRef.current?.getTracks().forEach((track) => track.stop());

        remoteStreamRef.current?.getTracks().forEach((track) => track.stop());

        localStreamRef.current = null;
        remoteStreamRef.current = null;

        setLocalStream(null);
        setRemoteStream(null);
        setScreenStream(null);

        setOtherUserId(null);

        changeCallStatus("idle");

        setIncomingCall(null);

        setIsMuted(false);
        setIsRemoteMuted(false);

        setIsCameraEnabled(false);
        setIsRemoteCameraEnabled(false);

        setIsScreenSharing(false);
        setIsRemoteScreenSharing(false);
    }

    // Recebe chamadas.
    useSocketEvent(
        "call:offer",
        async ({
            callerId,
            offer,
            isVideoCall,
            callerName,
            callerPicture,
        }: IncomingCall) => {
            const peerConnection = peerConnectionRef.current;

            if (peerConnection && callStatusRef.current === "connected") {
                await peerConnection.setRemoteDescription(offer);

                const answer = await peerConnection.createAnswer();

                await peerConnection.setLocalDescription(answer);

                emitAnswer({
                    receiverId: callerId,
                    answer,
                });

                return;
            }

            setIncomingCall({
                callerId,
                offer,
                isVideoCall,
                callerName,
                callerPicture,
            });

            changeCallStatus("receiving");
        },
    );

    // Recebe resposta da chamada.
    useSocketEvent(
        "call:answer",
        async ({ answer }: { answer: RTCSessionDescriptionInit }) => {
            const peerConnection = peerConnectionRef.current;

            if (!peerConnection) return;

            await peerConnection.setRemoteDescription(answer);

            for (const candidate of pendingCandidatesRef.current) {
                await peerConnection.addIceCandidate(candidate);
            }

            pendingCandidatesRef.current = [];

            changeCallStatus("connected");
        },
    );

    // Recebe candidatos ICE.
    useSocketEvent(
        "call:ice-candidate",
        async ({ candidate }: { candidate: RTCIceCandidateInit }) => {
            const peerConnection = peerConnectionRef.current;

            if (!peerConnection) return;

            if (peerConnection.remoteDescription) {
                await peerConnection.addIceCandidate(candidate);
            } else {
                pendingCandidatesRef.current.push(candidate);
            }
        },
    );

    useSocketEvent("call:reject", () => {
        endCall();
    });

    useSocketEvent("call:end", () => {
        endCall();
    });

    useSocketEvent("call:mute", ({ muted }: { muted: boolean }) => {
        setIsRemoteMuted(muted);
    });

    useSocketEvent("call:camera", ({ enabled }: { enabled: boolean }) => {
        setIsRemoteCameraEnabled(enabled);
    });

    // Recebe o estado de compartilhamento da outra pessoa.
    useSocketEvent("call:screen-share", ({ enabled }: { enabled: boolean }) => {
        setIsRemoteScreenSharing(enabled);
    });

    return {
        localStreamRef,
        remoteStreamRef,
        screenStreamRef,

        localStream,
        remoteStream,
        screenStream,

        callStatus,
        incomingCall,

        calledUser,
        setCalledUser,

        otherUserData,
        setOtherUserData,

        isMuted,
        isRemoteMuted,

        isCameraEnabled,
        isRemoteCameraEnabled,

        isScreenSharing,
        isRemoteScreenSharing,

        startCall,
        acceptCall,
        rejectCall,

        toggleMicrophone,
        toggleCamera,
        toggleScreenShare,

        startScreenShare,
        stopScreenShare,

        endCall,
    };
}
