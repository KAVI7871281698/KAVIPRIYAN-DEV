import { Link } from 'react-router-dom'
import * as assets from '../assets'
import Navbar from '../components/Navbar.jsx'
import LiveProjects from '../sections/Projects.jsx'
import '../styles/projects.css'

export default function Projects() {
  return (
    <div className="projects-page">
      <title>Live Projects | Kavipriyan R</title>
      <header className="projects-header">
        <Link to="/" aria-label="Kavipriyan R home">
          <img src={assets.kr} alt="" width="68" height="44" />
        </Link>
        <h1 id="projects-title">Live <span>Projects.</span></h1>
        <Navbar backTo="/about" backLabel="About me" />
      </header>
      <LiveProjects />
    </div>
  )
}
