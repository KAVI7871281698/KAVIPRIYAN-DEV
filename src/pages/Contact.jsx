import { Link, useLocation } from 'react-router-dom'
import * as assets from '../assets'
import Navbar from '../components/Navbar.jsx'
import ContactForm from '../sections/Contact.jsx'
import usePortfolio from '../hooks/usePortfolio.js'
import { resumeUrl } from '../data/projects.js'
import '../styles/contact.css'

export default function Contact() {
  const fromProjects = useLocation().state?.from === '/projects'
  const portfolio = usePortfolio()
  const { whatsapp, github, linkedin, email } = portfolio?.contact ?? {}
  const links = [
    ['WhatsApp', assets.whatsapp, whatsapp && 'https://wa.me/' + whatsapp.replace(/\D/g, '')],
    ['GitHub', assets.github, github],
    ['LinkedIn', assets.linkedin, linkedin],
    ['Email', assets.mail, email && 'mailto:' + email],
  ]

  return (
    <div className="contact-page">
      <title>Contact | Kavipriyan R</title>
      <header>
        <Link className="brand" to="/" aria-label="Kavipriyan R home">
          <img src={assets.kr} alt="" width="68" height="44" />
          <span>Kavipriyan R</span>
        </Link>
        <Navbar backTo={fromProjects ? '/projects' : '/'} backLabel={fromProjects ? 'Live Projects' : 'Home'} />
      </header>
      <div className="contact-layout">
        <section className="contact-info">
          <p className="contact-kicker">Contact</p>
          <h1>Get in <span>touch.</span></h1>
          <p>Have a project in mind or a question about my work? I’d love to hear from you.</p>
          <ul className="contact-methods">
            {links.map(([label, icon, href]) => (
              <li key={label}>
                <a href={href || undefined} target={href?.startsWith('https:') ? '_blank' : undefined}
                  rel="noopener noreferrer" aria-disabled={!href}>
                  <img src={icon} alt="" width="28" height="28" />
                  {label}
                  {href && <span aria-hidden="true">↗</span>}
                </a>
              </li>
            ))}
          </ul>
          {portfolio?.resume && (
            <a className="contact-download" href={resumeUrl(portfolio.resume)} download="Kavipriyan-R-Resume.pdf">
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M12 3v12m-5-5 5 5 5-5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4" />
              </svg>
              Download Résumé
            </a>
          )}
        </section>
        <ContactForm />
      </div>
    </div>
  )
}
