import { useEffect, useRef, useState, type ReactNode, type ComponentProps } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, AtSign, CircleAlert, Eye, EyeOff, KeyRound, LoaderCircle, LockKeyhole, Mail, UserRound } from "lucide-react";
import { GoogleLogin, useGoogleOAuth } from "@react-oauth/google";
import { Brand, Highlight } from "../Brand";
import "../landing/landing.css";
import "./auth.css";

function SnapshotPair({ signup }: { signup: boolean }) {
  return (
    <div className="auth-prints" data-signup={signup} aria-hidden="true">
      <figure>
        <img src={signup ? "/landing/signup-crew.jpg" : "/landing/cafe.jpg"} alt="" />
        <figcaption>{signup ? "the whole crew" : "out in town"}</figcaption>
      </figure>
      <figure>
        <img src={signup ? "/landing/phewa.jpg" : "/landing/dog.jpg"} alt="" />
        <figcaption>{signup ? "5 am club" : "beach day!"}</figcaption>
      </figure>
      <div className="snap-art camera"><img src="/landing/camera.png" alt="" /><i /><i /><i /></div>
      <div className="snap-art heart"><img src="/landing/heart.png" alt="" /><i /><i /><i /></div>
      <svg viewBox="0 0 146 80" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 11C11 53 85 83 75 43C68 21 39 62 86 68Q114 73 139 45M120 47L141 43L136 63" />
      </svg>
    </div>
  );
}

interface PageProps {
  title: string;
  accent: string;
  description: ReactNode;
  signup?: boolean;
  children: ReactNode;
}

export function AuthPage({ title, accent, description, signup = false, children }: PageProps) {
  useEffect(() => {
    const previous = document.title;
    document.title = title + " " + accent + " | MindSnap";
    window.scrollTo(0, 0);
    return () => { document.title = previous; };
  }, [title, accent]);

  return (
    <div className="snap-page auth-page">
      <header className="snap-header">
        <Brand />
        <Link className="auth-home" to="/"><ArrowLeft size={17} aria-hidden="true" /> Back to home</Link>
      </header>
      <main className="auth-layout">
        <SnapshotPair signup={signup} />
        <section className="auth-panel" aria-labelledby="auth-heading">
          <img className="auth-sticker" src={signup ? "/landing/camera.png" : "/landing/heart.png"} alt="" />
          <h1 id="auth-heading">{title} <Highlight>{accent}</Highlight></h1>
          <p className="auth-description">{description}</p>
          {children}
        </section>
      </main>
    </div>
  );
}

const icons = { email: Mail, password: LockKeyhole, fullName: UserRound, username: AtSign, otp: KeyRound,
  newPassword: LockKeyhole, confirmPassword: LockKeyhole };

interface FieldProps extends ComponentProps<"input"> {
  name: keyof typeof icons;
  label: string;
}

export function AuthField({ name, label, type = "text", ...props }: FieldProps) {
  const [visible, setVisible] = useState(false);
  const Icon = icons[name];
  return (
    <div className="auth-field">
      <label htmlFor={name}>{label}</label>
      <div className="auth-control">
        <Icon size={19} aria-hidden="true" />
        <input id={name} name={name} type={visible ? "text" : type} required {...props} />
        {type === "password" && (
          <button type="button" aria-label={(visible ? "Hide " : "Show ") + label.toLowerCase()}
            aria-controls={name} onClick={() => setVisible(v => !v)}>
            {visible ? <EyeOff size={19} /> : <Eye size={19} />}
          </button>
        )}
      </div>
    </div>
  );
}

export function Submit({ error, busy, children }: { error: string | null; busy: boolean; children: ReactNode }) {
  return (
    <>
      {error && <p className="auth-error" role="alert"><CircleAlert size={18} aria-hidden="true" />{error}</p>}
      <button type="submit" className="snap-button primary" disabled={busy}>
        {children}
        {busy ? <LoaderCircle className="animate-spin" size={19} aria-hidden="true" /> : <ArrowRight size={19} aria-hidden="true" />}
      </button>
    </>
  );
}

type GoogleProps = Pick<ComponentProps<typeof GoogleLogin>, "onSuccess" | "onError">;

export function GoogleOption({ onSuccess, onError }: GoogleProps) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const { scriptLoadedSuccessfully } = useGoogleOAuth();
  useEffect(() => {
    if (!box.current) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)));
    observer.observe(box.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={box} className="auth-google">
      {scriptLoadedSuccessfully && width > 0 && <>
        <div className="auth-divider">or</div>
        <GoogleLogin onSuccess={onSuccess} onError={onError} width={width}
          text="continue_with" shape="pill" theme="outline" size="large" />
      </>}
    </div>
  );
}

export function CodeField(props: Pick<FieldProps, "value" | "onChange">) {
  return <AuthField name="otp" label="Verification code" placeholder="6-digit code"
    autoComplete="one-time-code" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} {...props} />;
}
