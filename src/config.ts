// Everything you are likely to change lives here: add, remove or reorder films in this list.
// `video` takes any YouTube link (watch, youtu.be or shorts). `featured` films get their own
// screen in the 3D walk; `clip` is an optional short silent loop from public/clips.

export interface Film {
  id: string;
  title: string;
  category: string;
  ratio: "9:16" | "16:9";
  video: string;
  description: string;
  tags: string[];
  featured?: boolean;
  clip?: string;
  /** Colour the screen throws into the haze around it. */
  glow?: string;
}

export const films: Film[] = [
  {
    id: "fast-paced-03",
    title: "Fast-Paced Edit 03",
    category: "Fast-paced edits",
    ratio: "9:16",
    video: "https://youtube.com/shorts/qaAlt0JGyKA",
    description: "Pattern-interrupt hooks, rapid cutaways and micro sound design, built to stop the scroll.",
    tags: ["Viral hooks", "Micro-zooms", "SFX"],
    featured: true,
    clip: "fast-paced-03.mp4",
    glow: "#2f8f9a",
  },
  {
    id: "saas-01",
    title: "SaaS Product Video 01",
    category: "SaaS",
    ratio: "16:9",
    video: "https://youtu.be/h8LH8smtVwU",
    description: "A product walkthrough that turns complex UI workflows into 3D-perspective motion graphics.",
    tags: ["UI animation", "Product explainer", "After Effects"],
    featured: true,
    glow: "#c4667f",
  },
  {
    id: "talking-head-01",
    title: "Talking Head Edit 01",
    category: "Talking head",
    ratio: "9:16",
    video: "https://youtube.com/shorts/WBcNHW3HWYg",
    description: "Creator storytelling carried by kinetic typography, animated callouts and B-roll overlays.",
    tags: ["Kinetic typography", "Creator story", "B-roll"],
    featured: true,
    clip: "talking-head-01.mp4",
    glow: "#4a8fc0",
  },
  {
    id: "case-study-01",
    title: "Case Study 01",
    category: "Case studies",
    ratio: "16:9",
    video: "https://youtu.be/tiJvkzqG2oY",
    description: "A brand documentary that follows client growth through visual storytelling and data graphics.",
    tags: ["Docu-style", "Brand narrative", "Deep dive"],
    featured: true,
    glow: "#b5476a",
  },
  {
    id: "podcast-highlight-02",
    title: "Podcast Highlight 02",
    category: "Podcast highlights",
    ratio: "9:16",
    video: "https://youtube.com/shorts/YDZ15Fbn4KU",
    description: "A health and fitness excerpt on cortisol research, with animated evidence and sound design.",
    tags: ["Animated evidence", "Captions", "Dialogue"],
    featured: true,
    clip: "podcast-highlight-02.mp4",
    glow: "#d98324",
  },
  {
    id: "talking-head-02",
    title: "Talking Head Edit 02",
    category: "Talking head",
    ratio: "9:16",
    video: "https://youtube.com/shorts/1_tKST6tOOA",
    description: "A thought-leader reel cut for clarity, with no dead air and graphics that carry the message.",
    tags: ["Pop-up graphics", "Retention pacing", "Visual hooks"],
  },
  {
    id: "talking-head-03",
    title: "Talking Head Edit 03",
    category: "Talking head",
    ratio: "9:16",
    video: "https://youtube.com/shorts/xVRXBSPjpLg",
    description: "Cinematic grade, animated branded subtitles and framing that keeps the speaker front and centre.",
    tags: ["Colour grade", "Subtitles", "Framing"],
  },
  {
    id: "talking-head-04",
    title: "Talking Head Edit 04",
    category: "Talking head",
    ratio: "9:16",
    video: "https://youtube.com/shorts/Y09E29HmtD0",
    description: "Studio-mastered voice, with selective sound effects marking the key takeaways.",
    tags: ["Audio mastering", "Sound design", "Punch-ins"],
  },
  {
    id: "fast-paced-01",
    title: "Fast-Paced Edit 01",
    category: "Fast-paced edits",
    ratio: "9:16",
    video: "https://youtube.com/shorts/NIM_j5cVWW0",
    description: "Aggressive speed cuts and beat-matched transitions, paced to hold viewers.",
    tags: ["High retention", "Speed cut", "Sound sync"],
  },
  {
    id: "fast-paced-02",
    title: "Fast-Paced Edit 02",
    category: "Fast-paced edits",
    ratio: "9:16",
    video: "https://youtube.com/shorts/dHJg6uceDyw",
    description: "Kinetic cuts locked to the beat, with hard motion punches.",
    tags: ["Beat drop", "Dynamic VFX", "Velocity"],
  },
  {
    id: "fast-paced-04",
    title: "Fast-Paced Edit 04",
    category: "Fast-paced edits",
    ratio: "9:16",
    video: "https://youtube.com/shorts/QEROMqMd-eg",
    description: "Speed ramps and reframing that keep the momentum going from start to finish.",
    tags: ["Kinetic motion", "Speed ramps", "Flow"],
  },
  {
    id: "podcast-highlight-01",
    title: "Podcast Highlight 01",
    category: "Podcast highlights",
    ratio: "9:16",
    video: "https://youtube.com/shorts/5igFB28eyoE",
    description: "Speaker switching, reaction framing and punchy captions.",
    tags: ["Multi-cam", "Viral clip", "Dynamic subs"],
  },
  {
    id: "podcast-highlight-03",
    title: "Podcast Highlight 03",
    category: "Podcast highlights",
    ratio: "9:16",
    video: "https://youtube.com/shorts/UZew8l9wS80",
    description: "Split-frame dialogue with a hook that keeps people curious.",
    tags: ["Split frame", "Hook pacing", "Reactions"],
  },
  {
    id: "case-study-02",
    title: "Case Study 02 · Aham By Senco",
    category: "Case studies",
    ratio: "16:9",
    video: "https://youtu.be/HEdseIExbTs",
    description: "Commercial film and campaign showcase for Aham By Senco Titanium.",
    tags: ["Commercial", "Brand campaign", "Colour grade"],
  },
  {
    id: "music-video-01",
    title: "Music Video 01",
    category: "Music videos",
    ratio: "16:9",
    video: "https://youtu.be/LYhWxt61a_I",
    description: "Rhythm-locked transitions, stylised film grain and an atmospheric light treatment.",
    tags: ["Beat sync", "Colour grade", "Rhythmic cuts"],
  },
  {
    id: "podcast-01",
    title: "Podcast Episode 01 · India's Solar Empire",
    category: "Podcast",
    ratio: "16:9",
    video: "https://youtu.be/nQtBlMbJfpI",
    description: "Full episode with Surender Pal Singh Saluja, multi-cam switched and mastered for YouTube.",
    tags: ["Full episode", "Multi-cam", "Master audio"],
  },
];

export const youtubeId = (url: string) =>
  url.match(/(?:shorts\/|embed\/|youtu\.be\/|[?&]v=)([\w-]{11})/)?.[1] ?? "";

// Portrait films sit in the centre of YouTube's 16:9 still, so callers crop to the film's ratio.
export const stillUrl = (film: Film) => `https://i.ytimg.com/vi/${youtubeId(film.video)}/maxresdefault.jpg`;

/** The tools timeline: one track per group, one clip per tool. `length` is how long the clip is drawn. */
export const tools: { track: string; clips: { name: string; use: string; icon: string; length: number }[] }[] = [
  {
    track: "Edit and colour",
    clips: [
      { name: "Premiere Pro", use: "Editing", icon: "premiere.png", length: 5 },
      { name: "DaVinci Resolve", use: "Colour grading", icon: "davinci.png", length: 4 },
      { name: "CapCut", use: "Short-form edits", icon: "capcut.png", length: 3 },
    ],
  },
  {
    track: "Motion and design",
    clips: [
      { name: "After Effects", use: "Motion graphics", icon: "aftereffects.png", length: 4 },
      { name: "Blender", use: "3D", icon: "blender.png", length: 3 },
      { name: "Duik Angela", use: "Rigging", icon: "duik.png", length: 3 },
      { name: "Photoshop", use: "Images", icon: "photoshop.png", length: 3 },
      { name: "Illustrator", use: "Vector art", icon: "illustrator.png", length: 3 },
      { name: "Procreate", use: "Drawing", icon: "procreate.png", length: 3 },
    ],
  },
  {
    track: "AI filmmaking",
    clips: [
      { name: "Flow", use: "AI video", icon: "flow.png", length: 3 },
      { name: "Higgsfield", use: "AI video", icon: "higgsfield.png", length: 4 },
      { name: "Kling", use: "AI video", icon: "kling.png", length: 3 },
      { name: "Topaz", use: "Upscaling", icon: "topaz.png", length: 3 },
      { name: "ElevenLabs", use: "Voice", icon: "elevenlabs.png", length: 4 },
    ],
  },
];
