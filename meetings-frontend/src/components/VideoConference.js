import React, { useRef, useState, useEffect } from 'react';
import './VideoConference.css';

const VideoConference = ({ localStream, setLocalStream }) => {
    const localVideoRef = useRef(null);
    const [isMicOn, setIsMicOn] = useState(false);
    const [isCameraOn, setIsCameraOn] = useState(false);
    const [isScreenSharing, setIsScreenSharing] = useState(false);

    useEffect(() => {
        if (localStream && localVideoRef.current) {
            localVideoRef.current.srcObject = localStream;
        } else if (localVideoRef.current) {
            localVideoRef.current.srcObject = null;
        }
    }, [localStream]);

    const startCamera = async () => {
        if (localStream) return;
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
            setLocalStream(stream);
            setIsCameraOn(true);
            setIsMicOn(true);
        } catch (err) {
            alert("Could not access camera. Please check browser permissions.");
        }
    };

    const toggleScreenShare = async () => {
        if (isScreenSharing) {
            stopScreenShare();
        } else {
            try {
                const screenStream = await navigator.mediaDevices.getDisplayMedia({ video: true });
                setIsScreenSharing(true);

                const screenTrack = screenStream.getVideoTracks()[0];
                const cameraStream = await navigator.mediaDevices.getUserMedia({ video: true });
                const cameraTrack = cameraStream.getVideoTracks()[0];
                
                const audioStream = localStream || await navigator.mediaDevices.getUserMedia({ audio: true });
                const audioTrack = audioStream.getAudioTracks()[0];

                const combinedStream = new MediaStream([screenTrack, audioTrack]);
                setLocalStream(combinedStream);
                setIsCameraOn(false);

                screenTrack.onended = () => {
                    const newStream = new MediaStream([cameraTrack, audioTrack]);
                    setLocalStream(newStream);
                    setIsScreenSharing(false);
                    setIsCameraOn(true);
                };
            } catch (err) {
                alert("Could not access screen share. Please check browser permissions.");
            }
        }
    };
    
    const stopScreenShare = () => {
        if (!localStream) return;
        const videoTrack = localStream.getVideoTracks()[0];
        if (videoTrack.getSettings().displaySurface === 'monitor') {
             videoTrack.stop();
        }
    };

    const toggleTrack = (type) => {
        if (!localStream) return;
        const tracks = type === 'video' ? localStream.getVideoTracks() : localStream.getAudioTracks();
        if (tracks.length > 0) {
            tracks[0].enabled = !tracks[0].enabled;
            if (type === 'video') setIsCameraOn(tracks[0].enabled);
            else setIsMicOn(tracks[0].enabled);
        }
    };
    
    const stopMedia = () => {
        if (localStream) {
            localStream.getTracks().forEach(track => track.stop());
        }
        setLocalStream(null);
        setIsCameraOn(false);
        setIsMicOn(false);
        setIsScreenSharing(false);
    };

    return (
        <div className="video-conference-container">
            <div className="video-grid">
                <video ref={localVideoRef} autoPlay playsInline muted className="local-video" />
                {!localStream && <div className="video-placeholder">Your video is off</div>}
            </div>
            <div className="video-controls">
                {!localStream ? (
                    <button onClick={startCamera}>Start Camera</button>
                ) : (
                    <>
                        <button onClick={toggleScreenShare} disabled={!isCameraOn && isScreenSharing}>
                            {isScreenSharing ? 'Stop Sharing' : 'Share Screen'}
                        </button>
                        <button onClick={() => toggleTrack('video')} disabled={isScreenSharing}>
                            {isCameraOn ? 'Cam Off' : 'Cam On'}
                        </button>
                        <button onClick={() => toggleTrack('audio')}>
                            {isMicOn ? 'Mute Mic' : 'Unmute'}
                        </button>
                        <button onClick={stopMedia} className="stop-btn">Leave Call</button>
                    </>
                )}
            </div>
        </div>
    );
};

export default VideoConference;