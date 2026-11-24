import { useEffect, useRef } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { useLoading } from "../../context/LoadingProvider";
import { setProgress } from "../Loading";
import { createMascot } from "./Mascot";
import { setCharTimeline, killCharTimeline, setAllTimeline, mascotPose } from "../utils/GsapScroll";

/**
 * Full-viewport WebGL layer that hosts the camera-head mascot.
 * The mascot follows the cursor (head, eye, reaching arm), reacts to hover and clicks,
 * and is moved between the hero and About sections by a scrubbed GSAP timeline.
 */
const Scene = () => {
  const canvasDiv = useRef<HTMLDivElement | null>(null);
  const { setLoading } = useLoading();

  useEffect(() => {
    const containerEl = canvasDiv.current;
    if (!containerEl) return;

    const isMobile = () => window.innerWidth <= 1024;
    const reducedQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const progress = setProgress((value) => setLoading(value));

    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: window.devicePixelRatio < 2,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile() ? 1.5 : 1.75));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = !isMobile();
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    containerEl.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 0.55;

    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);

    // ---- lighting: tungsten key, cool rim, and a soft light that follows the cursor
    scene.add(new THREE.HemisphereLight("#f3efe8", "#121215", 0.7));
    const key = new THREE.DirectionalLight("#ffd6ae", 2.4);
    key.position.set(-4, 7, 6);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.left = -3;
    key.shadow.camera.right = 3;
    key.shadow.camera.top = 4;
    key.shadow.camera.bottom = -1;
    key.shadow.bias = -0.0004;
    key.shadow.radius = 4;
    scene.add(key);
    scene.add(key.target);
    const rim = new THREE.DirectionalLight("#cfe0ff", 1.8);
    rim.position.set(4, 4, -5);
    scene.add(rim);
    const cursorLight = new THREE.PointLight("#fff1e0", 4, 7, 1.6);
    scene.add(cursorLight);
    const flashLight = new THREE.PointLight("#ffffff", 0, 6, 2);
    scene.add(flashLight);

    const mascot = createMascot();
    scene.add(mascot.root);

    // ---- layout: where the mascot stands for the current viewport
    const layout = { heroX: 0, aboutX: 0, scale: 1, baseY: 0 };
    const MASCOT_HEIGHT = 3.85;
    const resize = () => {
      const w = containerEl.clientWidth || window.innerWidth;
      const h = containerEl.clientHeight || window.innerHeight;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      const mobile = w <= 1024 || camera.aspect < 1.05;
      // distance chosen so the mascot fills ~58% of the height on desktop
      camera.position.set(0, mobile ? 1.9 : 1.75, mobile ? 13.5 : 11.5);
      camera.lookAt(0, mobile ? 1.55 : 1.62, 0);
      camera.updateProjectionMatrix();
      const dist = camera.position.z;
      const visH = 2 * dist * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      const visW = visH * camera.aspect;
      layout.heroX = mobile ? 0 : visW * 0.21;
      layout.aboutX = mobile ? 0 : -visW * 0.24;
      layout.scale = 1;
      layout.baseY = 0;
      if (mobile) {
        // fit the mascot into the free band between the role line and the tagline
        const roles = document.querySelector(".landing-roles")?.getBoundingClientRect();
        const tagline = document.querySelector(".hero-tagline")?.getBoundingClientRect();
        const topPx = roles ? roles.bottom + 20 : h * 0.34;
        const bottomPx = tagline ? tagline.top - 12 : h * 0.72;
        const lookY = mobile ? 1.55 : 1.62;
        const toWorld = (px: number) => lookY + visH / 2 - (px / h) * visH;
        const top = toWorld(topPx);
        const bottom = toWorld(bottomPx);
        layout.scale = THREE.MathUtils.clamp((top - bottom) / MASCOT_HEIGHT, 0.45, 1);
        layout.baseY = bottom;
      }
      setCharTimeline(layout.heroX, layout.aboutX, mobile);
    };
    resize();

    // ---- pointer tracking
    const ndc = new THREE.Vector2(0.6, 0.2);
    const raycaster = new THREE.Raycaster();
    const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -1.6);
    const cursorWorld = new THREE.Vector3(0, 2, 1.6);
    const cursorSmoothed = new THREE.Vector3(0, 2, 1.6);
    let speed = 0;
    let lastMove = { x: 0, y: 0, t: performance.now() };
    let hover = false;
    let pointerInside = true;

    const setPointer = (clientX: number, clientY: number) => {
      const rect = containerEl.getBoundingClientRect();
      ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      const now = performance.now();
      const dist = Math.hypot(clientX - lastMove.x, clientY - lastMove.y);
      const dt = Math.max(16, now - lastMove.t);
      speed = Math.min(2, speed * 0.6 + (dist / dt) * 0.25);
      lastMove = { x: clientX, y: clientY, t: now };
      pointerInside = true;
    };
    const onMouseMove = (e: MouseEvent) => setPointer(e.clientX, e.clientY);
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches[0]) setPointer(e.touches[0].clientX, e.touches[0].clientY);
    };
    const onLeave = () => (pointerInside = false);
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement;
      if (target.closest("a, button, input, textarea, [role='button'], iframe")) return;
      if (window.scrollY > window.innerHeight * 1.6) return;
      setPointer(e.clientX, e.clientY);
      mascot.action();
    };
    document.addEventListener("mousemove", onMouseMove);
    document.addEventListener("touchmove", onTouchMove, { passive: true });
    document.addEventListener("touchstart", onTouchMove, { passive: true });
    document.documentElement.addEventListener("mouseleave", onLeave);
    document.addEventListener("pointerdown", onPointerDown);

    // ---- visibility: pause when scrolled past or tab hidden
    let isVisible = true;
    const checkVisibility = () => {
      isVisible = !document.hidden && window.scrollY < window.innerHeight * 2.6;
    };
    document.addEventListener("visibilitychange", checkVisibility);
    window.addEventListener("scroll", checkVisibility, { passive: true });

    let resizeTimer: ReturnType<typeof setTimeout> | undefined;
    const onResize = () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(resize, 150);
    };
    window.addEventListener("resize", onResize);
    window.addEventListener("orientationchange", onResize);

    const clock = new THREE.Clock();
    let frame = 0;
    let intro = 0;
    const animate = () => {
      frame = requestAnimationFrame(animate);
      if (!isVisible) {
        clock.getDelta();
        return;
      }
      const dt = Math.min(clock.getDelta(), 0.05);
      const reduced = reducedQuery.matches;

      // entrance: rise from below once, then hand over to the scroll pose
      intro = Math.min(1, intro + dt * 1.4);
      const introEase = 1 - Math.pow(1 - intro, 3);

      const pose = mascotPose;
      mascot.root.position.set(pose.x, layout.baseY + pose.y - (1 - introEase) * 1.2, 0);
      mascot.root.scale.setScalar(layout.scale * pose.scale);
      mascot.root.rotation.y = pose.rotY;

      // project the cursor onto a plane in front of the mascot
      raycaster.setFromCamera(ndc, camera);
      plane.constant = -1.6;
      if (raycaster.ray.intersectPlane(plane, cursorWorld)) {
        if (!pointerInside) cursorWorld.set(pose.x - 1.2, 2.2, 1.6);
        cursorSmoothed.lerp(cursorWorld, 1 - Math.exp(-18 * dt));
      }
      hover = raycaster.intersectObjects(mascot.hitTargets, false).length > 0;
      speed *= Math.exp(-3 * dt);

      cursorLight.position.set(cursorSmoothed.x, cursorSmoothed.y + 0.4, 2.6);
      cursorLight.intensity = 3.2 * pose.engage;
      flashLight.position.set(pose.x, 2.6, 2.2);
      flashLight.intensity = mascot.flashLevel() * 14;
      key.target.position.set(pose.x, 1.4, 0);
      key.position.set(pose.x - 4, 7, 6);

      mascot.update(dt, cursorSmoothed, { hover, speed, reduced, engage: pose.engage * introEase });
      renderer.render(scene, camera);
    };

    // compile once, then reveal
    renderer.compileAsync(scene, camera).finally(() => {
      progress.loaded();
      containerEl.classList.add("character-loaded");
      setAllTimeline();
      clock.getDelta();
      animate();
    });

    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(resizeTimer);
      killCharTimeline();
      document.removeEventListener("mousemove", onMouseMove);
      document.removeEventListener("touchmove", onTouchMove);
      document.removeEventListener("touchstart", onTouchMove);
      document.documentElement.removeEventListener("mouseleave", onLeave);
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("visibilitychange", checkVisibility);
      window.removeEventListener("scroll", checkVisibility);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("orientationchange", onResize);
      mascot.dispose();
      envTex.dispose();
      pmrem.dispose();
      renderer.dispose();
      if (containerEl.contains(renderer.domElement)) containerEl.removeChild(renderer.domElement);
    };
  }, [setLoading]);

  return (
    <div className="character-container" aria-hidden="true">
      <div className="character-model" ref={canvasDiv} />
    </div>
  );
};

export default Scene;
