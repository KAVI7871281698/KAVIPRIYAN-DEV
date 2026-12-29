import * as assets from '../assets'
import Navbar from '../components/Navbar.jsx'
import AboutMe from '../sections/About.jsx'
import '../styles/about.css'

export default function About() {
  return (
    <div className="about-page">
      <title>About | Kavipriyan R</title>
      <Navbar backTo="/" backLabel="Home" />
      <AboutMe />
      <img className="about-wave" src={assets.aboutWave} alt="" />
    </div>
  )
}
