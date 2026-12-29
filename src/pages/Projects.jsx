import * as assets from '../assets'
import Navbar from '../components/Navbar.jsx'
import LiveProjects from '../sections/Projects.jsx'
import '../styles/projects.css'

export default function Projects() {
  return (
    <div className="projects-page">
      <title>Live Projects | Kavipriyan R</title>
      <Navbar backTo="/about" backLabel="About me" />
      <LiveProjects />
      <img className="about-wave" src={assets.aboutWave} alt="" />
    </div>
  )
}
