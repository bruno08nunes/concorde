import {
    ChevronRight,
    Mic,
    PlayCircle,
    StopCircle,
    Trash2,
} from "lucide-react";
import IconButton from "../../IconButton";
import { useRef, useState } from "react";
import type { AudioStatus } from "../../../types/files";
import { userStartRecording, userStopRecording } from "../../../lib/socket";

interface RecordAudioButtonProps {
    onRecord: (audio: Blob) => void;
    recordingStatus?: AudioStatus;
    onRecordingChange?: (recordingStatus: AudioStatus) => void;
    hasPauseAudioButton?: boolean;
    hasDeleteAudioButton?: boolean;
    conversationId?: number;
}

export default function RecordAudioButton({
    onRecord,
    recordingStatus: controlledRecordingStatus,
    onRecordingChange,
    hasDeleteAudioButton = true,
    hasPauseAudioButton: hasStopAudioButton = true,
    conversationId,
}: RecordAudioButtonProps) {
    const [internalRecordingStatus, setInternalRecordingStatus] =
        useState<AudioStatus>("stopped");

    const isControlled = controlledRecordingStatus !== undefined;

    const recordingStatus = isControlled
        ? controlledRecordingStatus
        : internalRecordingStatus;

    function setRecordingStatus(value: AudioStatus) {
        if (!isControlled) {
            setInternalRecordingStatus(value);
        }

        onRecordingChange?.(value);
    }

    const mediaRecorderRef = useRef<MediaRecorder>(null);
    const mediaStreamRef = useRef<MediaStream>(null);
    const chunkRef = useRef<Blob[]>([]);
    const shouldDeleteRecordingRef = useRef(false);

    async function handleStartRecording() {
        const stream = await navigator.mediaDevices.getUserMedia({
            audio: true,
        });

        mediaStreamRef.current = stream;

        const mediaRecorder = new MediaRecorder(stream);
        chunkRef.current = [];

        mediaRecorder.ondataavailable = (e) => {
            if (e.data.size > 0) {
                chunkRef.current.push(e.data);
            }
        };

        mediaRecorder.onstop = () => {
            if (shouldDeleteRecordingRef.current) {
                chunkRef.current = [];
                shouldDeleteRecordingRef.current = false;
                return;
            }

            if (chunkRef.current.length === 0) {
                return;
            }

            const audioBlob = new Blob(chunkRef.current, {
                type: mediaRecorder.mimeType,
            });

            onRecord(audioBlob);
        };

        mediaRecorder.start();

        mediaRecorderRef.current = mediaRecorder;
        setRecordingStatus("recording");
        if (conversationId) {
            userStartRecording(conversationId);
        }
    }

    function handleStopRecording() {
        mediaRecorderRef.current?.stop();

        mediaStreamRef.current?.getTracks().forEach((track) => track.stop());

        mediaRecorderRef.current = null;
        mediaStreamRef.current = null;

        setRecordingStatus("stopped");
        if (conversationId) {
            userStopRecording(conversationId);
        }
    }

    function handleDeleteRecording() {
        shouldDeleteRecordingRef.current = true;
        handleStopRecording();
    }

    function handlePauseRecording() {
        setRecordingStatus("paused");
        mediaRecorderRef.current?.pause();
    }

    function handleResumeRecording() {
        setRecordingStatus("recording");
        mediaRecorderRef.current?.resume();
    }

    const showDeleteAudioButton =
        ["paused", "recording"].includes(recordingStatus) &&
        hasDeleteAudioButton;
    const showStopAudioButton =
        ["recording"].includes(recordingStatus) && hasStopAudioButton;
    const showResumeAudioButton =
        ["paused"].includes(recordingStatus) && hasStopAudioButton;

    return (
        <>
            {showDeleteAudioButton && (
                <IconButton onClick={handleDeleteRecording}>
                    <Trash2 className="size-5 sm:size-6" />
                </IconButton>
            )}
            {showStopAudioButton && (
                <IconButton onClick={handlePauseRecording}>
                    <StopCircle className="size-5 sm:size-6" />
                </IconButton>
            )}
            {showResumeAudioButton && (
                <IconButton onClick={handleResumeRecording}>
                    <PlayCircle className="size-5 sm:size-6" />
                </IconButton>
            )}
            {recordingStatus !== "stopped" ? (
                <IconButton onClick={handleStopRecording}>
                    <ChevronRight className="size-5 sm:size-6" />
                </IconButton>
            ) : (
                <IconButton onClick={handleStartRecording}>
                    <Mic className="size-5 sm:size-6" />
                </IconButton>
            )}
        </>
    );
}
