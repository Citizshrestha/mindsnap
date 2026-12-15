import { useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { ArrowRight, ArrowUp, ArrowUpRight, Menu, MessageCircle, Play, Plus, RotateCcw, Search, X } from "lucide-react";
import Conversation from "./Conversation";
import { Brand, Highlight } from "../Brand";
import StoryRail from "./StoryRail";
import "./landing.css";
import "./pages.css";

const pages = [
  ["/", "Home"],
  ["/stories", "Stories"],
  ["/how-it-works", "How it works"],
  ["/faq", "FAQ"],
];

const questions = [
  ["Is MindSnap free to join?", "Yes. Create an account with your email or sign up with Google to start sharing."],
  ["How long do stories last?", "Stories stay visible for 24 hours. Add your favorites to Highlights to keep them on your profile."],
  ["Can I call a friend?", "Open a conversation in Messages and choose the phone or video icon. Allow microphone or camera access when your browser asks."],
  ["What’s Mood Maker?", "Open your profile for a daily song, a little encouragement, and a small activity to try between conversations."],
  ["Can I try MindSnap before signing up?", "Yes. Try the story demo under How it works. The replies are examples and stay on this page."],
  ["How do I reset my password?", "Choose Forgot password on the login page. Enter your email, then use the six-digit code to set a new password."],
];

function Join() {
  return <Link className="snap-button primary" to="/register">Join MindSnap <ArrowRight size={20} /></Link>;
}

export function PublicSite() {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const [liked, setLiked] = useState<string[]>([]);
  const menu = useRef<HTMLButtonElement>(null);
  function toggle(photo: string) {
    setLiked(list => list.includes(photo) ? list.filter(item => item !== photo) : [...list, photo]);
  }

  useEffect(() => {
    const previous = document.title;
    if (pathname !== "/") document.title = pages.find(([path]) => path === pathname)?.[1] + " | MindSnap";
    window.scrollTo({ top: 0, behavior: "instant" });
    return () => { document.title = previous; };
  }, [pathname]);

  return (
    <div className="snap-page public-site" id="top">
      <header className="snap-header" onKeyDown={e => {
        if (e.key === "Escape" && open) { setOpen(false); menu.current?.focus(); }
      }} onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}
        onClick={e => { if ((e.target as Element).closest("a")) setOpen(false); }}>
        <Brand />
        <button ref={menu} className="menu-switch" aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open} aria-controls="site-menu" onClick={() => setOpen(!open)}>
          {open ? <X /> : <Menu />}
        </button>
        <nav id="site-menu" aria-label="Main navigation" data-open={open}>
          {pages.map(([to, label]) => <NavLink key={to} to={to} end>{label}</NavLink>)}
        </nav>
        <div className="snap-account">
          <Link to="/login">Log in</Link>
          <Link className="snap-button dark" to="/register">Get started <ArrowUpRight size={17} /></Link>
        </div>
      </header>
      <main key={pathname}>
        <Outlet context={{ liked, toggle }} />
      </main>
      <SiteFooter />
    </div>
  );
}

function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="footer-invite">
        <div className="footer-print" aria-hidden="true">
          <img loading="lazy" src="/landing/cafe.jpg" alt="" />coffee catch-up
        </div>
        <div>
          <h2>See you on<br /><span>MindSnap.</span></h2>
          <Join />
        </div>
        <div className="footer-print" aria-hidden="true">
          <img loading="lazy" src="/landing/dog.jpg" alt="" />my best friend
          <img loading="lazy" src="/landing/heart.png" alt="" />
        </div>
      </div>
      <div className="footer-links">
        <div>
          <Brand />
          <p>Stories, messages and calls for the people you’re closest to.</p>
        </div>
        <div>
          <h3>Explore</h3>
          {pages.map(([to, label]) => <Link key={to} to={to}>{label}</Link>)}
        </div>
        <div>
          <h3>Account</h3>
          <Link to="/register">Create an account <ArrowUpRight size={15} /></Link>
          <Link to="/login">Log in</Link>
          <Link to="/forgot-password">Reset password</Link>
        </div>
      </div>
      <div className="footer-base">
        <small>© {new Date().getFullYear()} MindSnap</small>
        <a href="#top">Back to top <ArrowUp size={17} /></a>
      </div>
    </footer>
  );
}

export default function Landing() {
  const [replay, setReplay] = useState(0);
  return (
    <>
    <section className="snap-hero" aria-labelledby="snap-title">
      <div className="snap-art camera" aria-hidden="true">
        <img src="/landing/camera.png" alt="" />
        <i /><i /><i />
      </div>
      <div className="snap-art heart" aria-hidden="true">
        <img src="/landing/heart.png" alt="" />
        <i /><i /><i />
      </div>
      <h1 id="snap-title">Life’s better<br />with <Highlight>your people.</Highlight></h1>
      <p>Share everyday moments, swap stories, and stay close<br className="desktop-break" /> to the friends who make life yours.</p>
      <div className="snap-actions">
        <Join />
        <Link className="snap-button outline" to="/how-it-works">
          <Play size={16} fill="currentColor" /> See how it works
        </Link>
      </div>
    </section>
    <StoryRail />
    <section id="features" className="snap-features">
      <div className="snap-intro">
        <MessageCircle size={34} strokeWidth={2.5} />
        <h2>From a story to<br />tomorrow’s plans.</h2>
        <p>Post a photo from the weekend. Catch up in a private chat, or switch to a voice or video call to plan the next one.</p>
        <Link className="tour-link" to="/how-it-works">Try a story reply <ArrowRight size={18} /></Link>
        <button onClick={() => setReplay(r => r + 1)}><RotateCcw size={17} /> Replay chat</button>
      </div>
      <div className="chat-demo" role="img" aria-label="A sample MindSnap chat where two friends plan a sunrise trip to the lake">
        <Conversation key={replay} />
      </div>
    </section>
      <Link className="more-link" to="/faq">Questions about MindSnap? <ArrowUpRight size={18} /></Link>
    </>
  );
}

export function StoriesPage() {
  return (
    <>
      <div className="page-heading">
        <h1>Little moments, <Highlight>big stories.</Highlight></h1>
        <p>Open a sample story. Swipe to the next one or leave a heart.</p>
      </div>
      <StoryRail gallery />
      <Link className="more-link" to="/how-it-works">See how replies work <ArrowRight size={18} /></Link>
    </>
  );
}

export function FAQ() {
  const [query, setQuery] = useState("");
  const matches = questions.filter(pair => pair.join(" ").toLowerCase().includes(query.trim().toLowerCase()));
  return (
    <>
      <div className="page-heading">
        <h1>Good to <Highlight>know.</Highlight></h1>
        <div className="faq-search">
          <Search size={20} aria-hidden="true" />
          <input type="search" aria-label="Search questions" placeholder="Search questions" value={query}
            onChange={e => setQuery(e.target.value)} />
        </div>
      </div>
      <section className="snap-faq" aria-label="Frequently asked questions">
        {matches.map(([question, answer]) => (
          <details key={question}>
            <summary>{question}<Plus aria-hidden="true" /></summary>
            <p>{answer}</p>
          </details>
        ))}
        {!matches.length && <p role="status">No matching questions. <button onClick={() => setQuery("")}>Show all questions</button></p>}
      </section>
    </>
  );
}
