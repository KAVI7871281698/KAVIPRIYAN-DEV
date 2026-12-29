import ProjectCard from '../components/ProjectCard.jsx'
import usePortfolio from '../hooks/usePortfolio.js'

export default function LiveProjects() {
  const portfolio = usePortfolio()

  return (
    <section className="project-gallery" aria-labelledby="projects-title">
      <h1 id="projects-title">Live <span>Projects.</span></h1>
      {!portfolio && <p role="status">Loading projects…</p>}
      {portfolio?.error && <p role="alert">Unable to load projects. Please refresh the page.</p>}
      {portfolio?.projects?.length === 0 && <p>No projects published yet.</p>}
      <div className="project-grid">
        {portfolio?.projects?.map(project => <ProjectCard key={project.id} project={project} />)}
      </div>
    </section>
  )
}
