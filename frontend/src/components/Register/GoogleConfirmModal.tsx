import React, { useEffect, useRef } from "react";

interface GoogleConfirmModalProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  name: string;
  email: string;
  picture?: string;
}

const GoogleConfirmModal: React.FC<GoogleConfirmModalProps> = ({
  open,
  onClose,
  onConfirm,
  name,
  email,
  picture,
}) => {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (open) dialog.current?.showModal();
    else dialog.current?.close();
  }, [open]);

  return (
    <dialog ref={dialog} className="auth-dialog" aria-labelledby="confirm-title" onCancel={onClose}>
      {picture && <img src={picture} alt="" referrerPolicy="no-referrer" />}
      <h2 id="confirm-title">Join with Google?</h2>
      <p>Create a MindSnap profile for <strong>{name || email}</strong>{name && <> ({email})</>}?</p>
      <button type="button" className="snap-button primary" onClick={onConfirm}>Create account</button>
      <button type="button" className="auth-cancel" onClick={onClose}>Cancel</button>
    </dialog>
  );
};

export default GoogleConfirmModal;
