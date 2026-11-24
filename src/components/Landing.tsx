import { PropsWithChildren } from "react";
import "./styles/Landing.css";
import { config } from "../config";

const Landing = ({ children }: PropsWithChildren) => {
  return (
    <section className="landing-section" id="landingDiv">
      <div className="landing-container">
        <div className="landing-copy">
          <p className="landing-kicker">
            <span className="reel-marker">00</span>
            {config.social.location.split(",")[0]}, India · {config.social.availability.toLowerCase()}
          </p>
          <h1 className="landing-title">
            <span className="hero-name-row">Priyanshu</span>
            <span className="hero-name-row">Dandapath</span>
          </h1>
          <p className="landing-roles">Video editor, motion designer and AI filmmaker</p>
          <p className="hero-tagline">
            Short-form, long-form and AI-assisted films cut so people stop scrolling and keep
            watching to the last frame.
          </p>
          <div className="hero-cta-group">
            <a href="#work" className="hero-cta-btn hero-cta-primary" data-cursor="disable">
              See the work
            </a>
            <a
              href={`mailto:${config.social.email}`}
              className="hero-cta-btn hero-cta-secondary"
              data-cursor="disable"
            >
              Start a project
            </a>
          </div>
        </div>
        <p className="landing-hint" aria-hidden="true">
          <span className="hint-key">Click</span> anywhere to slate a take
        </p>
      </div>
      {children}
    </section>
  );
};

export default Landing;
