import * as assets from '../assets'
import Navbar from '../components/Navbar.jsx'
import Hero from '../sections/Hero.jsx'

export default function Home() {
  return (
    <div className="home">
      <title>Kavipriyan R | Software Developer</title>
      <Navbar />
      <Hero />
      <img
        className="home-art"
        src={assets.kaviHero}
        style={{ maskImage: `url("${assets.kaviHeroMask}")` }}
        width="1536"
        height="1024"
        alt="Kavipriyan R"
        fetchPriority="high"
      />
    </div>
  )
}
