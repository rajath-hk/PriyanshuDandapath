import { useEffect, useRef } from "react";

/** Running SMPTE-style timecode (HH:MM:SS:FF at 25 fps) since the page opened. */
const Timecode = ({ className = "" }: { className?: string }) => {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const start = performance.now();
    const pad = (n: number) => n.toString().padStart(2, "0");
    let frame = 0;
    let last = -1;
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const total = Math.floor(((now - start) / 1000) * 25);
      if (total === last || !ref.current) return;
      last = total;
      const ff = total % 25;
      const s = Math.floor(total / 25);
      ref.current.textContent = `${pad(Math.floor(s / 3600))}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}:${pad(ff)}`;
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <span ref={ref} className={className}>
      00:00:00:00
    </span>
  );
};

export default Timecode;
