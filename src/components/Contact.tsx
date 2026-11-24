import { MdArrowOutward, MdCopyright, MdEmail, MdLocationOn } from "react-icons/md";
import { FaInstagram, FaLinkedinIn } from "react-icons/fa6";
import "./styles/Contact.css";
import { config } from "../config";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useEffect } from "react";

gsap.registerPlugin(ScrollTrigger);

const Contact = () => {
  useEffect(() => {
    const contactTimeline = gsap.timeline({
      scrollTrigger: {
        trigger: ".contact-section",
        start: "top 80%",
        end: "bottom center",
        toggleActions: "play none none none",
      },
    });

    contactTimeline.fromTo(
      ".contact-header-block",
      { opacity: 0, y: 12 },
      { opacity: 1, y: 0, duration: 0.45, ease: "expo.out" }
    );

    contactTimeline.fromTo(
      ".contact-card-box",
      { opacity: 0, y: 8 },
      { opacity: 1, y: 0, duration: 0.4, stagger: 0.05, ease: "expo.out" },
      "-=0.25"
    );

    return () => {
      contactTimeline.kill();
    };
  }, []);

  return (
    <footer className="contact-section" id="contact">
      <div className="contact-container">
        <div className="contact-header-block">
          <p className="section-marker">
            <span className="reel-marker">06</span>Contact
          </p>
          <h2 className="contact-title">Send the footage. I'll find the story.</h2>
          <p className="contact-invitation">
            YouTube channels, brand campaigns, motion design and short-form series, edited remotely for
            clients anywhere.
          </p>
          <div className="contact-primary-cta">
            <a
              href={`mailto:${config.social.email}`}
              className="contact-email-btn"
              data-cursor="disable"
              title="Email Priyanshu"
            >
              <MdEmail size={18} />
              <span>{config.social.email}</span>
              <MdArrowOutward size={16} className="cta-arrow" />
            </a>
          </div>
        </div>

        <div className="contact-grid">
          <div className="contact-card-box">
            <h4 className="card-heading">Availability</h4>
            <div className="contact-status-item">
              <span className="status-indicator" aria-hidden="true"></span>
              <span className="status-text">{config.social.availability}</span>
            </div>
          </div>

          <div className="contact-card-box">
            <h4 className="card-heading">Based in</h4>
            <div className="contact-location-item">
              <MdLocationOn size={16} className="loc-icon" />
              <span>{config.social.location}</span>
            </div>
          </div>

          <div className="contact-card-box">
            <h4 className="card-heading">Elsewhere</h4>
            <div className="contact-social-pills">
              {config.social.instagram && (
                <a
                  href={config.social.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="social-pill-link"
                  data-cursor="disable"
                >
                  <FaInstagram size={16} />
                  <span>Instagram</span>
                  <MdArrowOutward size={14} />
                </a>
              )}
              {config.social.linkedin && (
                <a
                  href={config.social.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="social-pill-link"
                  data-cursor="disable"
                >
                  <FaLinkedinIn size={16} />
                  <span>LinkedIn</span>
                  <MdArrowOutward size={14} />
                </a>
              )}
            </div>
          </div>
        </div>

        {/* Clean Footer Attribution Bar */}
        <div className="contact-footer-bar">
          <div className="footer-copyright">
            <MdCopyright size={16} />
            <span>
              {new Date().getFullYear()} {config.developer.fullName}, {config.developer.brandName}
            </span>
          </div>
          <div className="footer-attribution">
            <span>
              Site built on an open-source template by Redoyanul Haque, MIT license
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Contact;
