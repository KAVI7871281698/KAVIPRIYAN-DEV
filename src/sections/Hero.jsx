import { Link } from 'react-router-dom'
import usePortfolio from '../hooks/usePortfolio.js'
import { defaultSkills, getSkillIcon } from '../data/skills.js'
import ContactLink from '../components/ContactLink.jsx'

export default function Hero() {
  const portfolio = usePortfolio()
  const skills = portfolio?.skills ?? defaultSkills

  return (
    <section className="hero" aria-labelledby="hero-title">
      <p className="greeting">Hello, I&rsquo;m</p>
      <h1 id="hero-title">Kavipriyan R</h1>
      <p className="role">Software Developer</p>
      <p className="intro">
        I build scalable and user-friendly web &amp; mobile applications with a
        focus on clean architecture, performance, and great user experience.
      </p>
      <div className="hero-actions">
        <ContactLink />
        <Link className="about-link" to="/about">
          More About Me
          <svg viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" strokeWidth="2" fill="none">
            <path d="M3 12h17m-7-7 7 7-7 7" />
          </svg>
        </Link>
      </div>
      <ul className="stack" aria-label="Technologies">
        {skills.map(({ name, icon }, index) => (
          <li key={`${name}-${index}`}>
            {getSkillIcon(icon) && <img src={getSkillIcon(icon)} alt="" width="48" height="48" />}
            {name}
          </li>
        ))}
      </ul>
    </section>
  )
}
