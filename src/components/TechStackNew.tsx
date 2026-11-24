import "./styles/TechStackNew.css";

interface ToolItem {
  name: string;
  role: string;
  icon: string;
  url: string;
}

interface ToolCategory {
  category: string;
  badge: string;
  tools: ToolItem[];
}

const toolCategories: ToolCategory[] = [
  {
    category: "Editing and color",
    badge: "POST-PRODUCTION",
    tools: [
      {
        name: "Adobe Premiere Pro",
        role: "Rhythm and pacing",
        icon: "/images/tools/premiere.svg",
        url: "https://www.adobe.com/products/premiere.html",
      },
      {
        name: "DaVinci Resolve",
        role: "Color grading and mix",
        icon: "/images/tools/davinci.png",
        url: "https://www.blackmagicdesign.com/products/davinciresolve",
      },
      {
        name: "CapCut",
        role: "Short-form editing",
        icon: "/images/tools/capcut.svg",
        url: "https://www.capcut.com",
      },
    ],
  },
  {
    category: "Motion Design",
    badge: "ANIMATION & 3D",
    tools: [
      {
        name: "Adobe After Effects",
        role: "Motion graphics and animation",
        icon: "/images/tools/aftereffects.svg",
        url: "https://www.adobe.com/products/aftereffects.html",
      },
      {
        name: "Blender",
        role: "3D modeling and animation",
        icon: "/images/tools/blender.svg",
        url: "https://www.blender.org",
      },
      {
        name: "Duik Angela",
        role: "Character rigging and animation",
        icon: "/images/tools/duik.svg",
        url: "https://rxlaboratory.org/tools/duik-angela/",
      },
      {
        name: "Adobe Illustrator",
        role: "Vector assets and design",
        icon: "/images/tools/illustrator.svg",
        url: "https://www.adobe.com/products/illustrator.html",
      },
    ],
  },
  {
    category: "AI Filmmaking",
    badge: "GENERATIVE AI & PRODUCTION",
    tools: [
      {
        name: "Flow",
        role: "Generative video and prompts",
        icon: "/images/tools/flow.svg",
        url: "https://labs.google/flow",
      },
      {
        name: "Higgsfield AI",
        role: "Character and world motion",
        icon: "/images/tools/higgsfield.png",
        url: "https://higgsfield.ai",
      },
      {
        name: "Kling AI",
        role: "Realistic motion control",
        icon: "/images/tools/kling.svg",
        url: "https://klingai.com",
      },
      {
        name: "Adobe Photoshop",
        role: "Generative fill and concepts",
        icon: "/images/tools/photoshop.svg",
        url: "https://www.adobe.com/products/photoshop.html",
      },
      {
        name: "ElevenLabs",
        role: "Voice and sound FX",
        icon: "/images/tools/elevenlabs.svg",
        url: "https://elevenlabs.io",
      },
    ],
  },
  {
    category: "Design",
    badge: "DIGITAL ART & GRAPHICS",
    tools: [
      {
        name: "Adobe Illustrator",
        role: "Vectors and brand marks",
        icon: "/images/tools/illustrator.svg",
        url: "https://www.adobe.com/products/illustrator.html",
      },
      {
        name: "Adobe Photoshop",
        role: "Thumbnails and matte",
        icon: "/images/tools/photoshop.svg",
        url: "https://www.adobe.com/products/photoshop.html",
      },
      {
        name: "Procreate",
        role: "Digital illustration and art",
        icon: "/images/tools/procreate.png",
        url: "https://procreate.com",
      },
    ],
  },
];

const TechStackNew = () => {
  return (
    <section className="techstack-section" id="tools">
      <div className="techstack-container">
        {/* Section Header */}
        <div className="techstack-header section-head">
          <p className="section-marker">
            <span className="reel-marker">05</span>Tools
          </p>
          <h2 className="section-title">The kit behind the cut</h2>
          <p className="section-sub">
            Post-production, motion graphics and generative video, grouped by where they sit in the pipeline.
          </p>
        </div>

        {/* 4 Categorized Studio Cards */}
        <div className="techstack-categories-grid">
          {toolCategories.map((cat, idx) => (
            <div key={idx} className="techstack-category-card">
              <div className="category-card-header">
                <h3 className="category-title">{cat.category}</h3>
              </div>

              <div className="category-tools-list">
                {cat.tools.map((tool, tIdx) => (
                  <a
                    key={tIdx}
                    href={tool.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="tool-badge-item"
                    title={`Visit ${tool.name} website`}
                    data-cursor="disable"
                  >
                    <div className="tool-icon-wrapper">
                      <img
                        src={tool.icon}
                        alt={tool.name}
                        loading="lazy"
                        decoding="async"
                        className="tool-icon-img"
                      />
                    </div>
                    <div className="tool-text-meta">
                      <span className="tool-item-name">{tool.name}</span>
                      <span className="tool-item-role">{tool.role}</span>
                    </div>
                  </a>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default TechStackNew;
