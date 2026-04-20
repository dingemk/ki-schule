function ProjectPanel({ projectName, onProjectNameChange, onAddClass }) {
  return (
    <div className="card p-3 mb-3">
      <h5>Projekt</h5>

      <input
        type="text"
        className="form-control mb-2"
        placeholder="Projektname"
        value={projectName}
        onChange={(e) => onProjectNameChange(e.target.value)}
      />

      <button className="btn btn-primary" onClick={onAddClass}>
        Klasse hinzufügen
      </button>
    </div>
  );
}

export default ProjectPanel;