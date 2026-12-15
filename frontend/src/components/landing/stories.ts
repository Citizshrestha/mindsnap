export const stories = [
  { name: "Sam", avatar: "sam", photo: "concert", caption: "Lost my voice by the second song." },
  { name: "Mia", avatar: "mia", photo: "sunset", caption: "Stayed for the last bit of sun." },
  { name: "सागर", avatar: "sagar", photo: "phewa", caption: "बिहानै फेवातालमा 💙" },
  { name: "Zoe", avatar: "zoe", photo: "cafe", caption: "We said one coffee. That was three hours ago." },
  { name: "Alex", avatar: "alex", photo: "dog", caption: "First beach day. He’s still finding sand in his paws." },
  { name: "रोहन", avatar: "rohan", photo: "bus", caption: "Window seat ko lagi yeti fight 😂" },
  { name: "Hana", avatar: "hana", photo: "boudha", caption: "One more lap around Boudha before tea." },
];

export const wrap = (n: number) => ((n % stories.length) + stories.length) % stories.length;

// Map each story to its closest position on the arc, wrapping offscreen.
export function storyPosition(index: number, center: number) {
  const half = stories.length / 2;
  const distance = wrap(index - center + half) - half;
  return { distance, lift: -0.061 * distance * distance, tilt: -5.4 * distance };
}
