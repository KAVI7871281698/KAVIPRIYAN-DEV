import usePortfolio from '../hooks/usePortfolio.js'
import { resumeUrl } from '../data/projects.js'
import { Link } from 'react-router-dom'
import * as assets from '../assets'

const specialties = [
  { name: 'Web', tools: 'React', icon: assets.laptop },
  { name: 'Mobile', tools: 'Flutter', icon: assets.phone },
  { name: 'Backend', tools: 'Python, Django, Node.js', icon: assets.layers },
]

export default function AboutMe() {
  const portfolio = usePortfolio()
  return (
    <section className="about-section" id="about" aria-labelledby="about-title">
      <div className="about-portrait">
        <div className="portrait-frame">
          <img
            src={assets.kaviPortrait}
            width="1122"
            height="1402"
            alt="Kavipriyan R wearing a dark suit and glasses"
            fetchPriority="high"
          />
        </div>
      </div>
      <div className="about-copy">
        <h1 id="about-title">About <span>me.</span></h1>
        <p className="about-lead">
          I’m <strong>Kavipriyan R</strong>, a software developer building
          web and mobile applications.
        </p>
        <p>
          I pay attention to the moments that can make an app frustrating.
          Can someone tell what’s happening on a slow connection? Can they
          fix a mistake without starting over?
        </p>
        <p>
          I bring that same care to the code. I keep the interface, application
          logic and data access separate so each part is easier to test and change.
        </p>
        <dl className="about-tools">
          {specialties.map(({ name, tools, icon }) => (
            <div key={name}>
              <dt>
                <img src={icon} alt="" />
                {name}
              </dt>
              <dd>{tools}</dd>
            </div>
          ))}
        </dl>
        <div className="about-actions">
          <Link className="work-link" to="/projects">
            View My Work
            <svg viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" strokeWidth="2" fill="none">
              <path d="M3 12h17m-7-7 7 7-7 7" />
            </svg>
          </Link>
          {portfolio?.resume && (
            <a className="work-link resume-link" href={resumeUrl(portfolio.resume)} target="_blank" rel="noreferrer">
              View Résumé ↗
            </a>
          )}
        </div>
      </div>
    </section>
  )
}
