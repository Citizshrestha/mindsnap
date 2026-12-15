import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import "./brand.css";

export function Brand({ signedIn = false }: { signedIn?: boolean }) {
  return (
    <Link className={signedIn ? "snap-brand app-brand" : "snap-brand"} to={signedIn ? "/home" : "/"}>
      <svg viewBox="0 0 64 64" width="38" height="38" aria-hidden="true">
        <use href="/mindsnap.svg#mark" />
      </svg>
      MindSnap
    </Link>
  );
}

export function Highlight({ children }: { children: ReactNode }) {
  return (
    <em>{children}
      <svg viewBox="0 0 436 36" preserveAspectRatio="none" aria-hidden="true">
        <path d="M5 29C98 3 302 -3 429 17Q438 20 430 24C319 10 118 13 9 35Q-1 35 5 29Z" />
      </svg>
    </em>
  );
}
