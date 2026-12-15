import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, CheckCheck, ChevronLeft, Heart, RotateCcw, Send } from "lucide-react";
import { Highlight } from "../Brand";
import { stories } from "./stories";

const scenes = [
  { story: stories[2], replies: [
    ["Where is this?", "Phewa Lake! We’re going out again on Saturday. Coming?"],
    ["मलाई पनि लैजाऊ न!", "भोलि बिहान ६ बजे लेकसाइडमा भेटौँ? ☕"],
  ] },
  { story: stories[4], replies: [
    ["He’s so fast!", "Especially when he hears the treat bag 😂"],
    ["Beach walk tomorrow?", "Yes! Meet us by the pier at 9?"],
  ] },
  { story: stories[0], replies: [
    ["Did they play our song?", "For the encore! I got the whole thing on video."],
    ["Wish I was there!", "They just added a Friday show. Want to go together?"],
  ] },
];

export default function Tour() {
  const [choice, setChoice] = useState(0);
  const [reply, setReply] = useState<number | null>(null);
  const [received, setReceived] = useState(false);
  const [liked, setLiked] = useState(false);
  const { story, replies } = scenes[choice];
  const image = "/landing/" + story.photo + ".jpg";

  useEffect(() => {
    if (reply === null) return;
    const delay = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 1250;
    const timer = window.setTimeout(() => setReceived(true), delay);
    return () => window.clearTimeout(timer);
  }, [reply]);

  function restart(i: number) {
    setChoice(i);
    setReply(null);
    setReceived(false);
    setLiked(false);
  }

  return (
    <section className="snap-tour" aria-label="Interactive MindSnap demo">
      <div className="tour-copy">
        <p className="tour-kicker"><i /> Interactive demo</p>
        {reply === null ? <>
          <h1>Start with<br /> a <Highlight>story.</Highlight></h1>
          <p>Pick a friend’s story, then tap a reply on the photo. See how a moment turns into a private chat.</p>
        </> : <>
          <h1>Just the<br /> <Highlight>two of you.</Highlight></h1>
          <p>Your reply opens a conversation with {story.name}. Keep chatting, or call to make plans together.</p>
        </>}
        <div className="tour-people" role="group" aria-label="Choose a sample story">
          {scenes.map(({ story: s }, i) => (
            <button key={s.name} aria-pressed={i === choice} onClick={() => restart(i)}>
              <img src={`/landing/${s.avatar}.jpg`} alt="" />{s.name}
            </button>
          ))}
        </div>
        <p className="tour-note">These are sample replies. Nothing gets sent.</p>
      </div>
      <div className="tour-stage">
        <div className="tour-screen" data-chat={reply !== null}>
          {reply === null && <img key={image} className="tour-shot" src={image} alt="" />}
          <div className="tour-head">
            {reply !== null && <button aria-label="Back to story" onClick={() => restart(choice)}><ChevronLeft /></button>}
            <img src={`/landing/${story.avatar}.jpg`} alt="" />
            {story.name}
            {reply === null && <button aria-label="Like sample" aria-pressed={liked} onClick={() => setLiked(!liked)}>
              <Heart fill={liked ? "#ff446d" : "none"} />
            </button>}
          </div>
          {reply === null ? (
            <div className="tour-replies">
              <p>{story.caption}</p>
              {replies.map(([message], i) => (
                <button key={message} onClick={() => setReply(i)}>{message}<Send size={17} /></button>
              ))}
            </div>
          ) : (
            <div className="tour-thread" aria-live="polite">
              <small>You replied to {story.name}’s story</small>
              <img src={image} alt="" />
              <p>{replies[reply][0]} <CheckCheck size={16} /></p>
              {received ? <p>{replies[reply][1]}</p> : <span role="status" aria-label={story.name + " is typing"}><i /><i /><i /></span>}
              <button onClick={() => restart(choice)}><RotateCcw size={16} /> Try another reply</button>
            </div>
          )}
        </div>
        <span className="tour-annotation" aria-hidden="true">
          {reply === null ? "Your turn!" : "Just like that"}
          <svg viewBox="0 0 92 62"><path d="M4 7Q7 44 45 30C71 21 38 1 40 26Q42 56 85 51M72 39L87 51 71 60" /></svg>
        </span>
      </div>
      <Link className="snap-button primary" to="/register">Join MindSnap <ArrowRight size={19} /></Link>
    </section>
  );
}
