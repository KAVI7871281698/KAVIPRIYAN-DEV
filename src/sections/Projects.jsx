import { useEffect, useRef, useState } from 'react'
import ProjectCard from '../components/ProjectCard.jsx'
import { projectImage } from '../data/projects.js'
import usePortfolio from '../hooks/usePortfolio.js'

const number = value => String(value).padStart(2, '0')

export default function LiveProjects() {
  const portfolio = usePortfolio()
  const [selected, setSelected] = useState(null)
  const strip = useRef(null)
  const projects = portfolio?.projects ?? []
  const index = Math.max(0, projects.findIndex(project => project.id === selected))
  const count = projects.length

  function step(direction) {
    const next = (index + direction + count) % count
    setSelected(projects[next].id)
    if (strip.current.contains(document.activeElement)) {
      strip.current.children[next].focus({ preventScroll: true })
    }
  }

  useEffect(() => {
    const list = strip.current
    const button = list?.children[index]
    if (!button) return
    const left = button.offsetLeft
    if (left < list.scrollLeft || left + button.offsetWidth > list.scrollLeft + list.clientWidth) {
      list.scrollLeft = left - (list.clientWidth - button.offsetWidth) / 2
    }
  }, [index, count])

  function handleKey(event) {
    if (event.altKey || event.ctrlKey || event.metaKey || count < 2) return
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault()
      step(event.key === 'ArrowLeft' ? -1 : 1)
    }
  }

  return (
    <section className="project-gallery" aria-labelledby="projects-title" onKeyDown={handleKey}>
      {!portfolio && <p role="status">Loading projects…</p>}
      {portfolio?.error && <p role="alert">Unable to load projects. Please refresh the page.</p>}
      {portfolio?.projects?.length === 0 && <p>No projects published yet.</p>}
      {count > 0 && <ProjectCard project={projects[index]} number={number(index + 1)} />}
      {count > 1 && (
        <div className="project-controls">
          <div className="project-strip" ref={strip} role="group" aria-label="Choose project">
            {projects.map((project, i) => (
              <button key={project.id} type="button" aria-pressed={index === i}
                onClick={() => setSelected(project.id)}>
                <img src={projectImage(project.image)} alt="" loading="lazy" />
                <span>{project.title}</span>
              </button>
            ))}
          </div>
          <div className="project-pager">
            <span className="project-count" aria-hidden="true">
              <strong>{number(index + 1)}</strong>
              <span style={{ '--progress': `${100 * (index + 1) / count}%` }} />
              {number(count)}
            </span>
            {[-1, 1].map(direction => (
              <button key={direction} type="button" onClick={() => step(direction)}
                aria-label={direction === 1 ? 'Next project' : 'Previous project'}>
                <svg viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" strokeWidth="1.8" fill="none">
                  <path d="M3 12h17m-7-7 7 7-7 7" />
                </svg>
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  )
}
