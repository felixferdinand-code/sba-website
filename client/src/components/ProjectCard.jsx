import { Link } from 'react-router-dom'
import { ArrowUpRight, MapPin } from './Icons'

export default function ProjectCard({ project, large = false }) {
  return (
    <article className={`project-card ${large ? 'project-card-lg' : ''}`} data-reveal>
      <Link to={`/portofolio/${project.slug}`} className="project-media">
        <img src={project.image_url} alt={project.title} loading="lazy"
          onError={(e) => { e.currentTarget.src = '/placeholder.svg' }} />
        <span className="project-year">{project.year}</span>
        <span className="project-arrow"><ArrowUpRight size={18} /></span>
      </Link>
      <div className="project-body">
        <span className="project-cat">{project.category}</span>
        <h3><Link to={`/portofolio/${project.slug}`}>{project.title}</Link></h3>
        <div className="project-meta">
          <span><MapPin size={15} /> {project.location}</span>
          <span>{project.client}</span>
        </div>
      </div>
    </article>
  )
}
