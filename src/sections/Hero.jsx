import { useState } from 'react'
import heroImg from '../assets/images/hero.png'
import reactLogo from '../assets/logos/react.svg'
import viteLogo from '../assets/logos/vite.svg'
import Button from '../components/Button.jsx'

export default function Hero() {
  const [count, setCount] = useState(0)

  return (
    <section id="center">
      <div className="hero">
        <img src={heroImg} className="base" width="170" height="179" alt="" />
        <img src={reactLogo} className="framework" alt="React logo" />
        <img src={viteLogo} className="vite" alt="Vite logo" />
      </div>
      <div>
        <h1>Get started</h1>
        <p>
          Edit <code>src/App.jsx</code> and save to test <code>HMR</code>
        </p>
      </div>
      <Button
        type="button"
        className="counter"
        onClick={() => setCount((count) => count + 1)}
      >
        Count is {count}
      </Button>
    </section>
  )
}
