import { useState, useEffect, useCallback } from 'react';
import { socketService } from '../../services/socketServices';
import CallModal from '../message/CallModal';
import { toast } from 'react-toastify';

/**
 * Global Incoming Call Notification Component
 * Shows incoming call modal when someone calls you
 */
const IncomingCallNotification = () => {
  const [showCallModal, setShowCallModal] = useState(false);
  const [callType, setCallType] = useState<'voice' | 'video'>('voice');
  const [incomingCallData, setIncomingCallData] = useState<{
    id: string;
    name: string;
    profilePicture: string;
    conversationId?: string;
  } | null>(null);
  const [incomingSignal, setIncomingSignal] = useState<unknown>(null);

  const resetCallState = useCallback(() => {
    setShowCallModal(false);
    setIncomingCallData(null);
    setIncomingSignal(null);
  }, []);

  useEffect(() => {
    console.log('🔔 IncomingCallNotification mounted');

    let retryTimeout: ReturnType<typeof setTimeout> | null = null;
    let checkInterval: ReturnType<typeof setInterval> | null = null;

    const attachListener = (socket: NonNullable<ReturnType<typeof socketService.getSocket>>) => {
      // Remove any existing listener first
      socket.off('incomingCall');

      // Add the listener
      socket.on('incomingCall', (data: {
        from: string;
        callType: 'voice' | 'video';
        callerInfo: {
          id: string;
          name: string;
          profilePicture: string;
        };
        conversationId?: string;
        signal?: unknown;
      }) => {
        console.log('📞📞📞 INCOMING CALL RECEIVED! 📞📞📞');
        console.log('From:', data.callerInfo?.name);
        console.log('Type:', data.callType);
        console.log('Signal present:', !!data.signal);
        console.log('Full data:', data);

        setIncomingSignal(data.signal);
        setIncomingCallData({
          id: data.callerInfo.id,
          name: data.callerInfo.name,
          profilePicture: data.callerInfo.profilePicture,
          conversationId: data.conversationId,
        });
        setCallType(data.callType);
        setShowCallModal(true);

        console.log('✅ State updated - showCallModal should now be TRUE');

        toast.info(`📞 Incoming ${data.callType} call from ${data.callerInfo.name}`, {
          autoClose: 10000,
          position: 'top-center',
        });
      });

      socket.on('callRejected', resetCallState);
      socket.on('callEnded', resetCallState);
      socket.on('callTimeout', resetCallState);

      console.log(`✅ incomingCall listener attached. Count: ${socket.listeners('incomingCall').length}`);
    };

    const setupListener = () => {
      const socket = socketService.getSocket();

      if (!socket || !socket.connected) {
        console.log('⏳ Socket not ready, retrying in 1s...');
        retryTimeout = setTimeout(setupListener, 1000);
        return;
      }

      attachListener(socket);
    };

    // Initial setup
    setupListener();

    // Keep checking that listener is attached (in case socket reconnects)
    checkInterval = setInterval(() => {
      const socket = socketService.getSocket();
      if (socket && socket.connected) {
        const listeners = socket.listeners('incomingCall');
        if (listeners.length === 0) {
          console.log('🔄 Listener missing, reattaching...');
          attachListener(socket);
        }
      }
    }, 2000);

    return () => {
      if (retryTimeout) clearTimeout(retryTimeout);
      if (checkInterval) clearInterval(checkInterval);

      const socket = socketService.getSocket();
      if (socket) {
        socket.off('incomingCall');
        socket.off('callRejected');
        socket.off('callEnded');
        socket.off('callTimeout');
      }
    };
  }, [resetCallState]);

  // Don't render if no incoming call
  if (!showCallModal || !incomingCallData) {
    console.log('🚫 IncomingCallNotification: Not rendering', { showCallModal, hasCallData: !!incomingCallData });
    return null;
  }

  console.log('✅ IncomingCallNotification: RENDERING CALL MODAL', {
    isOpen: showCallModal,
    callType,
    isIncoming: true,
    caller: incomingCallData,
  });

  return (
    <CallModal
      isOpen={showCallModal}
      callType={callType}
      isIncoming={true}
      caller={{
        id: incomingCallData.id,
        name: incomingCallData.name,
        profilePicture: incomingCallData.profilePicture,
      }}
      onClose={resetCallState}
      onAccept={() => console.log('✅ Call accepted')}
      onReject={resetCallState}
      conversationId={incomingCallData.conversationId}
      incomingSignal={incomingSignal}
    />
  );
};

export default IncomingCallNotification;
