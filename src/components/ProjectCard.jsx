import { projectImage } from '../data/projects.js'

export default function ProjectCard({ project }) {
  const { title, image, description, technologies, url, requiresLogin } = project

  return (
    <article className="project-card">
      <img className="project-preview" src={projectImage(image)} alt="" width="960" height="600" />
      <div className="project-details">
        <h2>{title}</h2>
        <p>{description}</p>
        <ul aria-label="Technologies">
          {technologies.map(tech => <li key={tech}>{tech}</li>)}
        </ul>
        <div className="project-actions">
          <a href={url} target="_blank" rel="noopener noreferrer"
            aria-label={`Visit ${title} (opens in a new tab)`}>
            Visit Project
            <svg viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" strokeWidth="2" fill="none">
              <path d="M5 19 19 5M5 5h14v14" />
            </svg>
          </a>
          {requiresLogin && <small>Sign-in required</small>}
        </div>
      </div>
    </article>
  )
}
