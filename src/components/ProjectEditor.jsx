import { useEffect, useState } from 'react'
import { projectImage } from '../data/projects.js'

export default function ProjectEditor({ project, onSave, onCancel }) {
  const [image, setImage] = useState(null)
  useEffect(() => () => {
    if (image) URL.revokeObjectURL(image)
  }, [image])

  function selectImage(event) {
    const input = event.currentTarget
    const file = input.files[0]
    input.setCustomValidity(file?.size > 5 * 1024 * 1024 ? 'Choose an image up to 5 MB.' : '')
    setImage(file && !input.validationMessage ? URL.createObjectURL(file) : null)
    input.reportValidity()
  }

  return (
    <form className="project-editor" onSubmit={event => {
      event.preventDefault()
      onSave(new FormData(event.currentTarget))
    }}>
      <h2>{project.id ? 'Edit project' : 'New project'}</h2>
      <div className="editor-image">
        {(image || project.image) && (
          <img src={image || projectImage(project.image)} alt="Project preview" />
        )}
        <label>
          Project image
          <input type="file" name="image" accept="image/png,image/jpeg,image/webp"
            required={!project.id} onChange={selectImage} />
          <small>JPG, PNG or WebP, up to 5 MB. A wide image works best.</small>
        </label>
      </div>
      <label>
        Project title
        <input name="title" defaultValue={project.title} required maxLength={80} />
      </label>
      <label>
        Description
        <textarea name="description" defaultValue={project.description} rows={3} required maxLength={500} />
      </label>
      <label>
        Live project URL
        <input name="url" type="url" defaultValue={project.url} placeholder="https://example.com" required maxLength={2048} />
      </label>
      <label>
        Technologies
        <input name="technologies" defaultValue={project.technologies?.join(', ')}
          placeholder="React, Node.js" required maxLength={200} />
        <small>Separate technologies with commas.</small>
      </label>
      <label className="editor-check">
        <input type="checkbox" name="requiresLogin" defaultChecked={project.requiresLogin} />
        Visitors need to sign in to this project
      </label>
      <div className="admin-row">
        <button type="button" onClick={onCancel}>Cancel</button>
        <button className="primary">{project.id ? 'Save changes' : 'Publish project'}</button>
      </div>
    </form>
  )
}
