import { Link } from 'react-router-dom'
import { skills } from '../data/skills.js'

const contactUrl = import.meta.env.VITE_CONTACT_URL || 'mailto:?subject=Portfolio%20inquiry'

export default function Hero() {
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
        <a className="contact-link" href={contactUrl}>
          Get in Touch
          <svg viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" strokeWidth="2" fill="none">
            <path d="M5 19 19 5M5 5h14v14" />
          </svg>
        </a>
        <Link className="about-link" to="/about">
          More About Me
          <svg viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" strokeWidth="2" fill="none">
            <path d="M3 12h17m-7-7 7 7-7 7" />
          </svg>
        </Link>
      </div>
      <ul className="stack" aria-label="Technologies">
        {skills.map(({ name, icon }) => (
          <li key={name}>
            <img src={icon} alt="" width="48" height="48" />
            {name}
          </li>
        ))}
      </ul>
    </section>
  )
}
