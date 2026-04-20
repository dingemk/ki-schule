import ClassItem from "./ClassItem";

function ClassList({
  classes,
  onDeleteClass,
  onRenameClass,
  onDeleteImage,
}) {
  return (
    <div className="card p-3">
      <h5>Klassen</h5>

      {classes.length === 0 ? (
        <p className="text-muted">Noch keine Klassen vorhanden</p>
      ) : (
        classes.map((item) => (
          <ClassItem
            key={item.id}
            item={item}
            onDelete={onDeleteClass}
            onRename={onRenameClass}
            onDeleteImage={onDeleteImage}
          />
        ))
      )}
    </div>
  );
}

export default ClassList;