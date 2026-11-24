import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

/**
 * Pose of the 3D mascot, driven by scroll and read every frame by the Scene.
 * x / y are world units, rotY is radians, engage (0..1) is how strongly it follows the cursor.
 */
export const mascotPose = { x: 0, y: 0, scale: 1, rotY: 0, engage: 1 };

export function killCharTimeline() {
  ScrollTrigger.getById("char-master")?.kill();
}

export function setCharTimeline(heroX: number, aboutX: number, mobile: boolean) {
  killCharTimeline();

  const hero = { x: heroX, y: 0, scale: 1, rotY: mobile ? 0 : -0.18, engage: 1 };
  Object.assign(mascotPose, hero);

  const tl = gsap.timeline({
    defaults: { ease: "power1.inOut" },
    scrollTrigger: {
      id: "char-master",
      trigger: ".landing-section",
      start: "top top",
      endTrigger: ".whatIDO",
      end: mobile ? "top 40%" : "top top",
      scrub: 0.6,
      invalidateOnRefresh: true,
    },
  });

  if (!mobile) {
    // 0 → 1: hero → About. The mascot walks to the left and turns towards the text.
    tl.fromTo(mascotPose, { ...hero }, { x: aboutX, y: 0, scale: 1.06, rotY: 0.42, engage: 0.85, duration: 1 }, 0)
      .fromTo(".landing-container", { opacity: 1, y: 0 }, { opacity: 0, y: -24, duration: 0.5, ease: "power1.out" }, 0)
      .fromTo(".about-me", { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.6, ease: "power1.out" }, 0.35)
      // 1 → 1.25: reading hold
      .to(mascotPose, { rotY: 0.5, duration: 0.25 }, 1)
      // 1.25 → 1.7: exit upward before What I do arrives
      .to(mascotPose, { y: 2.6, engage: 0, duration: 0.45, ease: "power2.in" }, 1.25)
      .fromTo(".character-model", { opacity: 1 }, { opacity: 0, duration: 0.3, ease: "power1.in", immediateRender: false }, 1.35)
      .to(".about-me", { opacity: 0, y: -24, duration: 0.4, ease: "power1.in" }, 1.3)
      .to({}, { duration: 0.3 }, 1.7);
  } else {
    tl.fromTo(mascotPose, { ...hero }, { x: 0, y: 0.6, scale: 1, rotY: 0.25, engage: 0.8, duration: 1 }, 0)
      .fromTo(".landing-container", { opacity: 1, y: 0 }, { opacity: 0, y: -16, duration: 0.5, ease: "power1.out" }, 0)
      .fromTo(".about-me", { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.6, ease: "power1.out" }, 0.4)
      .to(mascotPose, { y: 2.6, engage: 0, duration: 0.8, ease: "power2.in" }, 1.2)
      .fromTo(".character-model", { opacity: 1 }, { opacity: 0, duration: 0.6, immediateRender: false }, 1.3);
  }
}

export function setAllTimeline() {
  ScrollTrigger.getById("creative-focus-tl")?.kill();
  const focusTimeline = gsap.timeline({
    scrollTrigger: {
      id: "creative-focus-tl",
      trigger: ".creative-focus-section",
      start: "top 75%",
      end: "bottom 30%",
      toggleActions: "play none none reverse",
    },
  });
  focusTimeline.fromTo(
    ".creative-focus-card",
    { opacity: 0, y: 12 },
    { opacity: 1, y: 0, duration: 0.45, stagger: 0.05, ease: "power2.out" }
  );
}
