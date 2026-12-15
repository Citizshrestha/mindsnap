import { useEffect, useRef, useState, type PointerEvent, type CSSProperties } from "react";
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, Heart, X } from "lucide-react";
import { useOutletContext } from "react-router-dom";
import { stories, storyPosition, wrap } from "./stories";

export interface StoryLikes {
  liked: string[];
  toggle: (photo: string) => void;
}

function useStoryMotion() {
  const rail = useRef<HTMLDivElement>(null);
  const [center, setCenter] = useState(3);
  const position = useRef(3);
  const target = useRef(3);
  const frame = useRef(0);
  const stride = useRef(1);
  const drag = useRef<{ id: number; start: number; last: number; time: number; velocity: number } | null>(null);
  const moved = useRef(false);

  function paint(value: number) {
    position.current = value;
    setCenter(value);
  }

  function settle(next: number) {
    cancelAnimationFrame(frame.current);
    target.current = next;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      paint(next);
      return;
    }
    const start = position.current;
    const startTime = performance.now();
    function tick(time: number) {
      const t = Math.max(0, Math.min(1, (time - startTime) / 410));
      paint(next + (start - next) * (1 - t) ** 3);
      if (t < 1) frame.current = requestAnimationFrame(tick);
    }
    frame.current = requestAnimationFrame(tick);
  }

  useEffect(() => {
    const node = rail.current;
    if (!node) return;
    const observer = new ResizeObserver(() => {
      stride.current = node.offsetWidth;
    });
    observer.observe(node);
    let timer: number;
    function wheel(event: WheelEvent) {
      if (event.ctrlKey || drag.current) return;
      const delta = event.shiftKey && !event.deltaX ? event.deltaY : event.deltaX;
      if (!delta || (!event.shiftKey && Math.abs(delta) <= Math.abs(event.deltaY))) return;
      event.preventDefault();
      cancelAnimationFrame(frame.current);
      clearTimeout(timer);
      const units = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? stride.current : 1;
      paint(position.current + delta * units / stride.current);
      target.current = Math.round(position.current);
      timer = window.setTimeout(() => {
        if (!drag.current) settle(target.current);
      }, 95);
    }
    node.addEventListener("wheel", wheel, { passive: false });
    return () => {
      node.removeEventListener("wheel", wheel);
      observer.disconnect();
      clearTimeout(timer);
      cancelAnimationFrame(frame.current);
    };
  }, []);

  function down(e: PointerEvent<HTMLDivElement>) {
    if (e.button !== 0 || !e.isPrimary) return;
    moved.current = false;
    drag.current = { id: e.pointerId, start: e.clientX, last: e.clientX, time: e.timeStamp, velocity: 0 };
    (e.target as Element).setPointerCapture(e.pointerId);
  }

  function move(e: PointerEvent<HTMLDivElement>) {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    if (!moved.current && Math.abs(e.clientX - d.start) < 6) return;
    moved.current = true;
    cancelAnimationFrame(frame.current);
    const delta = d.last - e.clientX;
    d.velocity = delta / Math.max(8, e.timeStamp - d.time);
    d.last = e.clientX;
    d.time = e.timeStamp;
    paint(position.current + delta / stride.current);
    e.currentTarget.dataset.dragging = "";
  }

  function finish(e: PointerEvent<HTMLDivElement>) {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    delete e.currentTarget.dataset.dragging;
    if (!moved.current) return;
    const coast = e.type === "pointerup" && e.timeStamp - d.time < 90
      ? Math.max(-1.3, Math.min(1.3, d.velocity * 155 / stride.current)) : 0;
    settle(Math.round(position.current + coast));
  }

  return {
    rail, center, moved, slide: (step: number) => settle(target.current + step),
    gestures: { onPointerDown: down, onPointerMove: move, onPointerUp: finish,
      onPointerCancel: finish, onLostPointerCapture: finish },
  };
}

export default function StoryRail({ gallery = false }: { gallery?: boolean }) {
  const { liked, toggle } = useOutletContext<StoryLikes>();
  const viewer = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState(3);
  const [direction, setDirection] = useState(0);
  const swipe = useRef<number | null>(null);
  const current = stories[index];
  const { rail, center, moved, slide, gestures } = useStoryMotion();
  const active = wrap(Math.round(center));

  function step(offset: number) {
    setDirection(offset);
    setIndex(i => wrap(i + offset));
  }

  function openStory(i: number) {
    setDirection(0);
    setIndex(i);
    viewer.current?.showModal();
  }

  const tiles = stories.map((story, i) => {
    const { distance, lift, tilt } = storyPosition(i, center);
    return (
      <button key={story.photo} className="story-tile" data-photo={story.photo}
        tabIndex={gallery ? 0 : -1}
        style={gallery ? undefined : {
          "--x": distance, "--lift": lift, "--tilt": tilt + "deg",
        } as CSSProperties}
        onClick={e => { if (!e.detail || !moved.current) openStory(i); }}
        aria-label={`View ${story.name}’s story`}>
        <img className="story-photo" src={`/landing/${story.photo}.jpg`} draggable={false} alt="" />
        <span className="story-author">
          <img src={`/landing/${story.avatar}.jpg`} alt="" />
          <span lang={/\p{Script=Devanagari}/u.test(story.name) ? "ne" : "en"}>{story.name}</span>
          <Heart size={19} fill={liked.includes(story.photo) ? "#ff446d" : "none"} />
        </span>
      </button>
    );
  });

  return (
    <section className={gallery ? "snap-gallery" : "snap-stories"} aria-label="Sample stories">
      {gallery ? <div className="story-grid">{tiles}</div> : <>
        <div ref={rail} className="story-rail" {...gestures} tabIndex={0} role="group"
          aria-roledescription="carousel" aria-label="Use arrow keys to browse stories and Enter to open"
          onKeyDown={e => {
            if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
              e.preventDefault();
              slide(e.key === "ArrowLeft" ? -1 : 1);
            } else if (e.key === "Enter" && e.target === e.currentTarget) openStory(active);
          }}>
          {tiles}
        </div>
        <button className="story-hint" onClick={() => openStory(active)}>
          Drag or tap a story
          <svg viewBox="0 0 82 58" aria-hidden="true">
            <path d="M5 4Q17 35 44 23C70 10 36 2 40 24Q43 43 75 48M62 35L76 48 59 53" />
          </svg>
        </button>
        <div className="story-controls">
          <button aria-label="Slide left" onClick={() => slide(-1)}><ArrowLeft size={19} /></button>
          <span aria-hidden="true">{stories.map((s, i) => <i key={s.photo} data-current={i === active} />)}</span>
          <span className="sr-only" aria-live="polite">{stories[active].name}, {active + 1} of {stories.length}</span>
          <button aria-label="Slide right" onClick={() => slide(1)}><ArrowRight size={19} /></button>
        </div>
      </>}
      <dialog className="story-viewer" ref={viewer} aria-label="Story preview"
        onClick={e => { if (e.target === viewer.current) viewer.current.close(); }}
        onKeyDown={e => {
          if (e.key === "ArrowRight") step(1);
          if (e.key === "ArrowLeft") step(-1);
        }}>
        <div className="story-frame"
          onPointerDown={e => {
            if (!e.isPrimary || e.button !== 0 || (e.target as Element).closest("button")) return;
            swipe.current = e.clientX;
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerCancel={() => { swipe.current = null; }}
          onPointerUp={e => {
            if (swipe.current !== null && Math.abs(swipe.current - e.clientX) > 38) {
              step(swipe.current > e.clientX ? 1 : -1);
            }
            swipe.current = null;
          }}>
          <img key={current.photo} className="story-photo" data-direction={direction}
            src={`/landing/${current.photo}.jpg`} draggable={false} alt="" />
          <div className="story-author">
            <img src={`/landing/${current.avatar}.jpg`} alt="" />
            <span lang={/\p{Script=Devanagari}/u.test(current.name) ? "ne" : "en"}>{current.name}</span>
            <button aria-label="Close preview" onClick={() => viewer.current?.close()}><X /></button>
          </div>
          <button aria-label="Previous story" onClick={() => step(-1)}><ChevronLeft /></button>
          <button aria-label="Next story" onClick={() => step(1)}><ChevronRight /></button>
          <div className="story-bottom" aria-live="polite">
            <p>{current.caption}</p>
            <button aria-label="Like story" aria-pressed={liked.includes(current.photo)} onClick={() => toggle(current.photo)}>
              <Heart fill={liked.includes(current.photo) ? "#ff446d" : "none"} />
            </button>
          </div>
        </div>
      </dialog>
    </section>
  );
}
