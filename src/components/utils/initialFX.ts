import { TextSplitter } from "../../utils/textSplitter";
import gsap from "gsap";
import { lenis } from "../Navbar";

const EASE = "expo.out";

export function initialFX() {
  document.body.style.overflowY = "auto";
  if (lenis) {
    lenis.start();
  }
  document.getElementsByTagName("main")[0].classList.add("main-active");

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduced) return;

  // The one entrance: the name rises letter by letter, the rest fades up with it.
  const name = new TextSplitter(Array.from(document.querySelectorAll(".landing-title .hero-name-row")), {
    type: "chars,lines",
    linesClass: "split-line",
  });
  gsap.fromTo(
    name.chars,
    { opacity: 0, yPercent: 60 },
    { opacity: 1, yPercent: 0, duration: 0.9, ease: EASE, stagger: 0.025, delay: 0.1 }
  );

  gsap.fromTo(
    [".landing-kicker", ".landing-roles", ".hero-tagline", ".hero-cta-group", ".landing-hint", ".header"],
    { opacity: 0, y: 8 },
    { opacity: 1, y: 0, duration: 0.45, ease: EASE, stagger: 0.05, delay: 0.35 }
  );
}
