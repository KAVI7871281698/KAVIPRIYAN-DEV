import { Link, useLocation } from 'react-router-dom'

export default function ContactLink() {
  const { pathname } = useLocation()
  return (
    <Link className="contact-link" to="/contact" state={{ from: pathname }}>
      Get in Touch
      <svg viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" strokeWidth="2" fill="none">
        <path d="M5 19 19 5M5 5h14v14" />
      </svg>
    </Link>
  )
}
