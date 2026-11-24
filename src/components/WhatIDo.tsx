import { useState, KeyboardEvent } from "react";
import "./styles/WhatIDo.css";
import { config } from "../config";
import { MdExpandMore } from "react-icons/md";

interface SkillCardData {
  title: string;
  description: string;
  details: string;
  tools: string[];
}

const WhatIDo = () => {
  const [expandedCards, setExpandedCards] = useState<{ [key: number]: boolean }>({
    0: false,
    1: false,
  });

  const cards: SkillCardData[] = [
    config.skills.develop,
    config.skills.design,
  ];

  const toggleCard = (index: number) => {
    setExpandedCards((prev) => ({
      ...prev,
      [index]: !prev[index],
    }));
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>, index: number) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      toggleCard(index);
    }
  };

  return (
    <div className="whatIDO" id="what-i-do">
      <div className="what-box">
        <div className="section-head">
          <p className="section-marker">
            <span className="reel-marker">02</span>What I do
          </p>
          <h2 className="section-title">Two crafts, one timeline</h2>
          <p className="section-sub">
            Editing decides what people feel. Motion and AI film decide what they remember.
          </p>
        </div>
      </div>

      {/* Right Service Cards Container */}
      <div className="what-box">
        <div className="what-box-in">
          {cards.map((card, index) => {
            const isExpanded = Boolean(expandedCards[index]);
            return (
              <div
                key={index}
                className={`what-content ${isExpanded ? "what-content-expanded" : ""}`}
                onClick={() => toggleCard(index)}
                onKeyDown={(e) => handleKeyDown(e, index)}
                tabIndex={0}
                role="button"
                aria-expanded={isExpanded}
                aria-label={`${card.title}, show tools`}
                data-cursor="pointer"
              >
                <span className="what-index">{String(index + 1).padStart(2, "0")}</span>
                {/* Card Content Block */}
                <div className="what-content-in">
                  <h3 className="what-card-title">{card.title}</h3>
                  <h4 className="what-card-subtitle">{card.description}</h4>
                  <p className="what-card-details">{card.details}</p>

                  {/* Expandable Skills Drawer */}
                  <div
                    className={`what-skills-drawer ${
                      isExpanded ? "drawer-open" : ""
                    }`}
                  >
                    <h5 className="what-skills-heading">Tools and skills</h5>
                    <div className="what-content-flex">
                      {card.tools.map((tool, tIdx) => (
                        <span key={tIdx} className="what-tags">
                          {tool}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Bottom Toggle Bar with Animated Arrow */}
                  <div className="what-card-bottom">
                    <span className="what-toggle-label">
                      {isExpanded ? "Hide tools" : "Show tools"}
                    </span>
                    <div
                      className={`what-arrow-btn ${
                        isExpanded ? "arrow-rotated" : ""
                      }`}
                      aria-hidden="true"
                    >
                      <MdExpandMore size={18} />
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default WhatIDo;
