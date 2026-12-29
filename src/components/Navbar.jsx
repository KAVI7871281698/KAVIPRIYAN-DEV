import { Link } from 'react-router-dom'
import * as assets from '../assets'

export default function Navbar({ backTo, backLabel }) {
  return (
    <nav className="site-nav" aria-label="Main">
      {!backTo ? (
        <Link className="brand" to="/" aria-label="Kavipriyan R home">
          <img src={assets.kr} alt="" width="68" height="44" />
          <span>Kavipriyan R</span>
        </Link>
      ) : (
        <Link className="page-link" to={backTo}>
          {backLabel}
          <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M3 12h17m-7-7 7 7-7 7" />
          </svg>
        </Link>
      )}
    </nav>
  )
}
