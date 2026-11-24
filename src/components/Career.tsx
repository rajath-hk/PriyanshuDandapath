import "./styles/Career.css";

interface FocusItem {
  number: string;
  title: string;
  subtitle: string;
  description: string;
  tags: string[];
}

const focusItems: FocusItem[] = [
  {
    number: "01",
    title: "Short-form storytelling",
    subtitle: "High-retention pacing",
    description:
      "Fast-paced Reels, talking-head edits, and podcast highlights with deliberate pacing, clear visual hierarchy, and strong storytelling.",
    tags: ["Retention", "Speed ramping", "Hooks", "Pattern interrupts"],
  },
  {
    number: "02",
    title: "Motion design and visual effects",
    subtitle: "Kinetic type and 3D motion",
    description:
      "Kinetic typography, compositing, 3D elements, and motion graphics that make ideas visually engaging.",
    tags: ["Kinetic type", "2D and 3D animation", "VFX compositing", "Brand motion"],
  },
  {
    number: "03",
    title: "Long-form and AI filmmaking",
    subtitle: "Narrative and generative film",
    description:
      "Case studies, podcast episodes, music videos, SaaS product videos, and AI-assisted visual storytelling.",
    tags: ["Video essays", "Multi-cam podcasts", "AI workflows", "Sound mastering"],
  },
];

const Career = () => {
  return (
    <section className="creative-focus-section career-section section-container" id="creative-focus">
      <div className="creative-focus-container">
        <div className="creative-focus-header section-head">
          <p className="section-marker">
            <span className="reel-marker">03</span>Disciplines
          </p>
          <h2 className="section-title">Where the work goes</h2>
          <p className="section-sub">
            Short-form retention, motion design and long-form or AI-assisted films.
          </p>
        </div>

        <div className="creative-focus-grid">
          {focusItems.map((item) => (
            <div key={item.number} className="creative-focus-card career-info-box">
              <span className="focus-number-badge">{item.number}</span>
              <div className="focus-heading">
                <h3 className="focus-item-title">{item.title}</h3>
                <span className="focus-subtitle-tag">{item.subtitle}</span>
              </div>
              <p className="focus-item-desc">{item.description}</p>

              <div className="focus-tags-row">
                {item.tags.map((tag, tIdx) => (
                  <span key={tIdx} className="focus-tag">
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Career;
