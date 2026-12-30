import ContactLink from './ContactLink.jsx'
import TechnologyIcon from './TechnologyIcon.jsx'
import { projectImage, technologyIcons } from '../data/projects.js'

export default function ProjectCard({ project, number }) {
  const { title, image, description, technologies, url, requiresLogin } = project

  return (
    <article className="project-card">
      <div className="project-details" aria-live="polite" aria-atomic="true">
        <div key={project.id} className="project-copy">
          <p className="project-index">Project {number}</p>
          <h2>{title}</h2>
          <p className="project-description">{description}</p>
          <ul aria-label="Technologies">
            {technologies.map((tech, i) => {
              const icon = technologyIcons.get(tech.toLowerCase())
              return (
                <li key={i}>
                  <TechnologyIcon name={tech} icon={icon} />
                  {tech}
                </li>
              )
            })}
          </ul>
        </div>
        <div className="project-actions">
          <a href={url} target="_blank" rel="noopener noreferrer"
            aria-label={`Visit ${title} (opens in a new tab)`}>
            Visit Project
            <svg viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" strokeWidth="2" fill="none">
              <path d="M5 19 19 5M5 5h14v14" />
            </svg>
          </a>
          <ContactLink />
          {requiresLogin && (
            <small>
              <svg viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" strokeWidth="1.8" fill="none">
                <rect x="5" y="10" width="14" height="11" rx="2" />
                <path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3" />
              </svg>
              Sign-in required
            </small>
          )}
        </div>
      </div>
      <div className="project-stage" aria-hidden="true">
        <div className="project-orbits" />
        <div className="project-screen">
          <img key={image} src={projectImage(image)} alt="" width="960" height="600" />
        </div>
        <div className="project-base" />
      </div>
    </article>
  )
}
