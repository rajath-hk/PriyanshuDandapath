import "./styles/About.css";
import { config } from "../config";

const About = () => {
  return (
    <div className="about-section" id="about">
      <div className="about-me">
        <p className="section-marker">
          <span className="reel-marker">01</span>About
        </p>
        <p className="about-lede">{config.about.headline}</p>
        <p className="para">
          {config.about.description}
        </p>
      </div>
    </div>
  );
};

export default About;
