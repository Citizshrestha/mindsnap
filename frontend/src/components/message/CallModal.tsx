import { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { FaPhoneSlash, FaMicrophone, FaMicrophoneSlash, FaVideo, FaVideoSlash, FaPhone } from 'react-icons/fa';
import Peer from 'simple-peer';
import { socketService } from '../../services/socketServices';
import { toast } from 'react-toastify';

// SimplePeer type for TypeScript
type SimplePeerInstance = InstanceType<typeof Peer>;

interface CallModalProps {
  isOpen: boolean;
  callType: 'voice' | 'video';
  isIncoming: boolean;
  caller: {
    id: string;
    name: string;
    profilePicture: string;
  };
  onClose: () => void;
  onAccept?: () => void;
  onReject?: () => void;
  conversationId?: string;
  incomingSignal?: unknown;
}

const CallModal: React.FC<CallModalProps> = ({
  isOpen,
  callType,
  isIncoming,
  caller,
  onClose,
  onAccept,
  onReject,
  conversationId,
  incomingSignal,
}) => {
  const [callStatus, setCallStatus] = useState<'ringing' | 'connecting' | 'connected' | 'ended'>('ringing');
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const [callDuration, setCallDuration] = useState(0);
  const [timeoutMessage, setTimeoutMessage] = useState('');

  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const peerRef = useRef<SimplePeerInstance | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const durationIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const callTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const ringtoneRef = useRef<HTMLAudioElement | null>(null);
  const incomingSignalRef = useRef<unknown>(null);
  const isInitializedRef = useRef(false);
  const isCleanedUpRef = useRef(false);

  // Store incoming signal from prop
  useEffect(() => {
    if (incomingSignal && isIncoming) {
      console.log('📞 Storing incoming signal from prop');
      incomingSignalRef.current = incomingSignal;
    }
  }, [incomingSignal, isIncoming]);

  // Cleanup function - uses refs instead of state to avoid dependency issues
  const cleanup = useCallback(() => {
    if (isCleanedUpRef.current) return;
    isCleanedUpRef.current = true;

    console.log('🧹 Cleaning up call resources');

    // Stop ringtone
    if (ringtoneRef.current) {
      ringtoneRef.current.pause();
      ringtoneRef.current.currentTime = 0;
      ringtoneRef.current = null;
    }

    // Stop all media tracks
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        track.stop();
        console.log(`🎥 Stopped ${track.kind} track`);
      });
      streamRef.current = null;
    }

    // Clear video elements
    if (localVideoRef.current) {
      localVideoRef.current.srcObject = null;
    }
    if (remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = null;
    }

    // Close peer connection
    if (peerRef.current) {
      peerRef.current.destroy();
      peerRef.current = null;
    }

    // Clear intervals and timeouts
    if (durationIntervalRef.current) {
      clearInterval(durationIntervalRef.current);
      durationIntervalRef.current = null;
    }

    if (callTimeoutRef.current) {
      clearTimeout(callTimeoutRef.current);
      callTimeoutRef.current = null;
    }

    setCallDuration(0);
    isInitializedRef.current = false;
  }, []);

  const stopRingtone = useCallback(() => {
    if (ringtoneRef.current) {
      ringtoneRef.current.pause();
      ringtoneRef.current.currentTime = 0;
      ringtoneRef.current = null;
    }
  }, []);

  // Initialize media
  const initializeMedia = useCallback(async () => {
    try {
      console.log(`🎥 Requesting ${callType} media access...`);
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: callType === 'video' ? {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          facingMode: 'user'
        } : false,
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });

      console.log('✅ Media stream obtained:', mediaStream.getTracks().map(t => t.kind));
      streamRef.current = mediaStream;

      // Display local video immediately
      if (localVideoRef.current && callType === 'video') {
        localVideoRef.current.srcObject = mediaStream;
        console.log('✅ Local video attached to video element');
      }

      return mediaStream;
    } catch (error) {
      console.error('❌ Error accessing media devices:', error);
      toast.error('Could not access camera/microphone. Please check permissions.');
      return null;
    }
  }, [callType]);

  // Create peer connection (for caller)
  const createPeer = useCallback((mediaStream: MediaStream) => {
    if (peerRef.current) {
      console.log('⚠️ Peer already exists, skipping creation');
      return peerRef.current;
    }

    console.log('📞 Creating peer as initiator (caller)');

    const peer = new Peer({
      initiator: true,
      trickle: false,
      stream: mediaStream,
      config: {
        iceServers: [
          { urls: 'stun:stun.l.google.com:19302' },
          { urls: 'stun:stun1.l.google.com:19302' },
          { urls: 'stun:stun2.l.google.com:19302' },
        ],
      },
    });

    peer.on('signal', (signalData) => {
      console.log('📡 Sending signal to receiver');
      const socket = socketService.getSocket();
      const currentUserId = localStorage.getItem('userId');
      const currentUserName = localStorage.getItem('username') || 'Someone';
      const currentUserPic = localStorage.getItem('profilePicture') || '';

      if (!socket || !socket.connected) {
        console.error('❌ Socket not available or not connected!');
        toast.error('Connection error. Please refresh and try again.');
        return;
      }

      socket.emit('callUser', {
        userToCall: caller.id,
        signalData: signalData,
        from: currentUserId,
        callType: callType,
        conversationId: conversationId,
        callerInfo: {
          id: currentUserId,
          name: currentUserName,
          profilePicture: currentUserPic,
        },
      });

      console.log('✅ Call signal emitted successfully');
    });

    peer.on('stream', (remoteStream) => {
      console.log('📺 Received remote stream:', remoteStream.getTracks().map(t => t.kind));
      if (remoteVideoRef.current) {
        remoteVideoRef.current.srcObject = remoteStream;
      }
      setCallStatus('connected');
      stopRingtone();
      toast.success('Call connected!');
    });

    peer.on('connect', () => {
      console.log('✅ Peer connection established');
      setCallStatus('connected');
      stopRingtone();
    });

    peer.on('close', () => {
      console.log('🔌 Peer connection closed');
    });

    peer.on('error', (err) => {
      console.error('❌ Peer error:', err);
    });

    peerRef.current = peer;
    return peer;
  }, [caller.id, callType, conversationId, stopRingtone]);

  // Answer peer connection (for receiver)
  const answerPeer = useCallback((mediaStream: MediaStream, signal: unknown) => {
    if (peerRef.current) {
      console.log('⚠️ Peer already exists, skipping creation');
      return peerRef.current;
    }

    console.log('📞 Creating peer as receiver (answering call)');

    const peer = new Peer({
      initiator: false,
      trickle: false,
      stream: mediaStream,
      config: {
        iceServers: [
          { urls: 'stun:stun.l.google.com:19302' },
          { urls: 'stun:stun1.l.google.com:19302' },
          { urls: 'stun:stun2.l.google.com:19302' },
        ],
      },
    });

    peer.on('signal', (signalData) => {
      console.log('📡 Sending answer signal to caller');
      socketService.getSocket()?.emit('answerCall', {
        signal: signalData,
        to: caller.id,
        conversationId: conversationId,
      });
    });

    peer.on('stream', (remoteStream) => {
      console.log('📺 Received remote stream:', remoteStream.getTracks().map(t => t.kind));
      if (remoteVideoRef.current) {
        remoteVideoRef.current.srcObject = remoteStream;
      }
      setCallStatus('connected');
      stopRingtone();
      toast.success('Call connected!');
    });

    peer.on('connect', () => {
      console.log('✅ Peer connection established');
      setCallStatus('connected');
      stopRingtone();
    });

    peer.on('close', () => {
      console.log('🔌 Peer connection closed');
    });

    peer.on('error', (err) => {
      console.error('❌ Peer error:', err);
    });

    console.log('📡 Signaling with received signal...');
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    peer.signal(signal as any);
    peerRef.current = peer;
    return peer;
  }, [caller.id, conversationId, stopRingtone]);

  // Socket event handlers
  useEffect(() => {
    if (!isOpen) return;

    const socket = socketService.getSocket();
    if (!socket) return;

    const handleCallAccepted = (data: { signal: unknown }) => {
      console.log('✅ Call accepted by receiver, signaling peer...');
      if (peerRef.current && data.signal) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        peerRef.current.signal(data.signal as any);
        setCallStatus('connecting');
        stopRingtone();
      }
    };

    const handleCallEnded = () => {
      console.log('📞 Call ended by other user');
      setCallStatus('ended');
      setTimeoutMessage('Call ended');
      stopRingtone();
      cleanup();
      setTimeout(() => {
        onClose();
      }, 1500);
    };

    const handleCallRejected = () => {
      console.log('❌ Call rejected by receiver');
      setCallStatus('ended');
      setTimeoutMessage('Call declined');
      stopRingtone();
      toast.info('Call declined');
      cleanup();
      setTimeout(() => {
        onClose();
      }, 1500);
    };

    const handleCallTimeoutEvent = () => {
      console.log('⏱️ Call timeout from server');
      setCallStatus('ended');
      setTimeoutMessage('No answer');
      stopRingtone();
      toast.info('No answer');
      cleanup();
      setTimeout(() => {
        onClose();
      }, 2000);
    };

    socket.on('callAccepted', handleCallAccepted);
    socket.on('callEnded', handleCallEnded);
    socket.on('callRejected', handleCallRejected);
    socket.on('callTimeout', handleCallTimeoutEvent);

    return () => {
      socket.off('callAccepted', handleCallAccepted);
      socket.off('callEnded', handleCallEnded);
      socket.off('callRejected', handleCallRejected);
      socket.off('callTimeout', handleCallTimeoutEvent);
    };
  }, [isOpen, cleanup, onClose, stopRingtone]);

  // Initialize call when modal opens - ONLY ONCE
  useEffect(() => {
    if (!isOpen || isInitializedRef.current) return;

    isInitializedRef.current = true;
    isCleanedUpRef.current = false;

    console.log(`📞 Call modal opened - ${isIncoming ? 'Incoming' : 'Outgoing'} ${callType} call`);

    // Play ringtone (don't block on errors)
    try {
      ringtoneRef.current = new Audio();
      ringtoneRef.current.src = isIncoming ? '/sounds/incoming-call.mp3' : '/sounds/outgoing-call.mp3';
      ringtoneRef.current.loop = true;
      ringtoneRef.current.volume = 0.5;
      ringtoneRef.current.play().catch(() => {
        // Silently fail - audio might not be available
      });
    } catch {
      // Silently fail
    }

    // For outgoing calls only, initialize media and create peer
    if (!isIncoming) {
      const initOutgoingCall = async () => {
        const mediaStream = await initializeMedia();
        if (mediaStream && !peerRef.current) {
          setCallStatus('ringing');
          createPeer(mediaStream);

          // Set 60 second timeout for no answer
          callTimeoutRef.current = setTimeout(() => {
            console.log('⏱️ Call timeout - no answer');
            setCallStatus('ended');
            setTimeoutMessage('No answer');
            stopRingtone();

            socketService.getSocket()?.emit('callTimeout', {
              to: caller.id,
              conversationId: conversationId,
            });

            toast.info('No answer');
            cleanup();
            setTimeout(() => onClose(), 2000);
          }, 60000);
        }
      };

      initOutgoingCall();
    }

    // Cleanup on unmount
    return () => {
      cleanup();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  // Start duration counter when call connects
  useEffect(() => {
    if (callStatus === 'connected') {
      durationIntervalRef.current = setInterval(() => {
        setCallDuration((prev) => prev + 1);
      }, 1000);
    }

    return () => {
      if (durationIntervalRef.current) {
        clearInterval(durationIntervalRef.current);
        durationIntervalRef.current = null;
      }
    };
  }, [callStatus]);

  const handleAcceptCall = async () => {
    console.log('✅ Accepting call...');
    stopRingtone();

    if (onAccept) {
      onAccept();
    }

    // Clear any timeout
    if (callTimeoutRef.current) {
      clearTimeout(callTimeoutRef.current);
      callTimeoutRef.current = null;
    }

    setCallStatus('connecting');

    // Initialize media
    const mediaStream = await initializeMedia();
    if (!mediaStream) {
      toast.error('Failed to access camera/microphone');
      handleRejectCall();
      return;
    }

    // Answer the call with the signal from the caller
    const signalToUse = incomingSignal || incomingSignalRef.current;
    if (signalToUse) {
      console.log('✅ Using signal to answer call');
      answerPeer(mediaStream, signalToUse);
    } else {
      console.error('❌ No incoming signal found!');
      toast.error('Failed to connect - no signal received');
      cleanup();
      onClose();
    }
  };

  const handleRejectCall = () => {
    console.log('❌ Rejecting call...');
    stopRingtone();

    if (onReject) {
      onReject();
    }

    // Emit reject event
    socketService.getSocket()?.emit('rejectCall', {
      to: caller.id,
      conversationId: conversationId,
    });

    cleanup();
    onClose();
  };

  const handleEndCall = () => {
    console.log('📞 Ending call...');
    setCallStatus('ended');
    stopRingtone();

    // Emit end call event with duration
    const currentUserId = localStorage.getItem('userId');
    socketService.getSocket()?.emit('endCall', {
      to: caller.id,
      conversationId: conversationId,
      duration: callDuration,
      endedBy: currentUserId,
    });

    toast.info(`Call ended - ${formatDuration(callDuration)}`);

    cleanup();
    setTimeout(() => onClose(), 1000);
  };

  const toggleMute = () => {
    if (streamRef.current) {
      streamRef.current.getAudioTracks().forEach((track) => {
        track.enabled = !track.enabled;
      });
      setIsMuted(!isMuted);
      toast.info(isMuted ? 'Microphone on' : 'Microphone muted');
    }
  };

  const toggleVideo = () => {
    if (streamRef.current && callType === 'video') {
      streamRef.current.getVideoTracks().forEach((track) => {
        track.enabled = !track.enabled;
      });
      setIsVideoOff(!isVideoOff);
      toast.info(isVideoOff ? 'Camera on' : 'Camera off');
    }
  };

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  if (!isOpen) return null;

  // Log when rendering for debugging
  if (isIncoming) {
    console.log('🎨 CallModal RENDERING for INCOMING call', {
      isOpen,
      callType,
      caller: caller.name,
      callStatus,
    });
  }

  // Use Portal to render modal at document root level
  // This ensures it's not affected by any parent component's CSS or z-index
  return createPortal(
    <div className="fixed inset-0 z-[9999999] bg-black/90 flex items-center justify-center">
      <div className="bg-gradient-to-br from-purple-900 to-indigo-900 rounded-3xl p-8 max-w-2xl w-full mx-4 shadow-2xl">
        {/* Call Status Header */}
        <div className="text-center mb-8">
          <div className="mb-4 relative">
            <img
              src={caller.profilePicture || '/default-avatar.png'}
              alt={caller.name}
              className="w-28 h-28 rounded-full mx-auto border-4 border-white/30 shadow-lg object-cover"
              onError={(e) => (e.currentTarget.src = '/default-avatar.png')}
            />
            {callStatus === 'ringing' && (
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-32 h-32 rounded-full border-4 border-green-400 animate-ping opacity-75"></div>
              </div>
            )}
          </div>
          <h2 className="text-2xl font-bold text-white mb-2">{caller.name}</h2>
          <p className="text-white/70 text-lg">
            {callStatus === 'ringing' && isIncoming && `Incoming ${callType} call...`}
            {callStatus === 'ringing' && !isIncoming && 'Calling...'}
            {callStatus === 'connecting' && 'Connecting...'}
            {callStatus === 'connected' && formatDuration(callDuration)}
            {callStatus === 'ended' && (timeoutMessage || 'Call ended')}
          </p>
        </div>

        {/* Video Container */}
        {callType === 'video' && (callStatus === 'connected' || callStatus === 'connecting') && (
          <div className="relative mb-6 bg-black rounded-2xl overflow-hidden" style={{ height: '400px' }}>
            {/* Remote Video (Main) */}
            <video
              ref={remoteVideoRef}
              autoPlay
              playsInline
              className="w-full h-full object-cover"
            />

            {/* Local Video (Picture-in-Picture) */}
            <div className="absolute bottom-4 right-4 w-32 h-24 bg-gray-800 rounded-lg overflow-hidden border-2 border-white/30">
              <video
                ref={localVideoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover"
                style={{ transform: 'scaleX(-1)' }}
              />
            </div>
          </div>
        )}

        {/* Call Controls */}
        <div className="flex justify-center items-center gap-6">
          {callStatus === 'ringing' && isIncoming ? (
            <>
              {/* Accept Call Button */}
              <button
                onClick={handleAcceptCall}
                className="bg-green-500 hover:bg-green-600 text-white rounded-full p-6 shadow-lg transition-all transform hover:scale-110 animate-pulse"
                title="Accept Call"
              >
                <FaPhone size={32} />
              </button>

              {/* Reject Call Button */}
              <button
                onClick={handleRejectCall}
                className="bg-red-500 hover:bg-red-600 text-white rounded-full p-6 shadow-lg transition-all transform hover:scale-110"
                title="Reject Call"
              >
                <FaPhoneSlash size={32} />
              </button>
            </>
          ) : callStatus !== 'ended' ? (
            <>
              {/* Mute Button */}
              <button
                onClick={toggleMute}
                className={`${isMuted ? 'bg-red-500 hover:bg-red-600' : 'bg-gray-700 hover:bg-gray-600'
                  } text-white rounded-full p-5 shadow-lg transition-all transform hover:scale-110`}
                title={isMuted ? 'Unmute' : 'Mute'}
              >
                {isMuted ? <FaMicrophoneSlash size={24} /> : <FaMicrophone size={24} />}
              </button>

              {/* Video Toggle (only for video calls) */}
              {callType === 'video' && (
                <button
                  onClick={toggleVideo}
                  className={`${isVideoOff ? 'bg-red-500 hover:bg-red-600' : 'bg-gray-700 hover:bg-gray-600'
                    } text-white rounded-full p-5 shadow-lg transition-all transform hover:scale-110`}
                  title={isVideoOff ? 'Turn Camera On' : 'Turn Camera Off'}
                >
                  {isVideoOff ? <FaVideoSlash size={24} /> : <FaVideo size={24} />}
                </button>
              )}

              {/* End Call Button */}
              <button
                onClick={handleEndCall}
                className="bg-red-500 hover:bg-red-600 text-white rounded-full p-6 shadow-lg transition-all transform hover:scale-110"
                title="End Call"
              >
                <FaPhoneSlash size={28} />
              </button>
            </>
          ) : null}
        </div>

        {/* Ringing Animation for Outgoing Calls */}
        {callStatus === 'ringing' && !isIncoming && (
          <div className="mt-6 flex justify-center">
            <div className="flex gap-2">
              <div className="w-3 h-3 bg-white/50 rounded-full animate-bounce" style={{ animationDelay: '0s' }}></div>
              <div className="w-3 h-3 bg-white/50 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
              <div className="w-3 h-3 bg-white/50 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></div>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
};

export default CallModal;
