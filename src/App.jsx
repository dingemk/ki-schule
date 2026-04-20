import { useState, useEffect } from "react";
import "bootstrap/dist/css/bootstrap.min.css";
import ProjectPanel from "./components/ProjectPanel";
import ClassList from "./components/ClassList";
import CameraPanel from "./components/CameraPanel";
import TrainingPanel from "./components/TrainingPanel";
import PredictionPanel from "./components/PredictionPanel";

function App() {
  const [projectName, setProjectName] = useState(() => {
    const saved = localStorage.getItem("ki-schule-project");
    if (!saved) return "";

    try {
      const data = JSON.parse(saved);
      return data.projectName || "";
    } catch {
      return "";
    }
  });

  const [classes, setClasses] = useState(() => {
    const saved = localStorage.getItem("ki-schule-project");
    if (!saved) return [];

    try {
      const data = JSON.parse(saved);
      return (data.classes || []).map((item) => ({
        ...item,
        images: item.images || [],
      }));
    } catch {
      return [];
    }
  });

  const [trainedModel, setTrainedModel] = useState(null);
  const [classNames, setClassNames] = useState([]);
  const [modelImageSize, setModelImageSize] = useState(64);

  useEffect(() => {
    localStorage.setItem(
      "ki-schule-project",
      JSON.stringify({ projectName, classes })
    );
  }, [projectName, classes]);

  function addClass() {
    const newClass = {
      id: crypto.randomUUID(),
      name: `Klasse ${classes.length + 1}`,
      images: [],
    };

    setClasses((prevClasses) => [...prevClasses, newClass]);
  }

  function deleteClass(id) {
    setClasses((prevClasses) =>
      prevClasses.filter((c) => c.id !== id)
    );
  }

  function renameClass(id, newName) {
    setClasses((prevClasses) =>
      prevClasses.map((c) =>
        c.id === id ? { ...c, name: newName } : c
      )
    );
  }

  function addImageToClass(classId, imageDataUrl) {
    setClasses((prevClasses) =>
      prevClasses.map((c) =>
        c.id === classId
          ? { ...c, images: [...(c.images || []), imageDataUrl] }
          : c
      )
    );
  }

  function deleteImageFromClass(classId, imageIndex) {
    setClasses((prevClasses) =>
      prevClasses.map((c) =>
        c.id === classId
          ? {
            ...c,
            images: c.images.filter((_, index) => index !== imageIndex),
          }
          : c
      )
    );
  }

  function exportProject() {
    const projectData = {
      projectName,
      classes,
    };

    const jsonString = JSON.stringify(projectData, null, 2);
    const blob = new Blob([jsonString], { type: "application/json" });
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;

    const safeFileName = (projectName || "ki-schule-project")
      .toLowerCase()
      .replace(/\s+/g, "-");

    link.download = `${safeFileName}.json`;
    link.click();

    URL.revokeObjectURL(url);
  }

  function importProject(event) {
    const file = event.target.files && event.target.files[0];
    if (!file) return;

    const reader = new FileReader();

    reader.onload = () => {
      try {
        const importedData = JSON.parse(reader.result);

        const importedProjectName = importedData.projectName || "";
        const importedClasses = (importedData.classes || []).map((item) => ({
          id: item.id || crypto.randomUUID(),
          name: item.name || "Unbenannte Klasse",
          images: item.images || [],
        }));

        setProjectName(importedProjectName);
        setClasses(importedClasses);
      } catch (error) {
        console.error("Fehler beim Importieren:", error);
        alert("Die Datei konnte nicht importiert werden.");
      }
    };

    reader.readAsText(file);
    event.target.value = "";
  }

  function handleModelReady(result) {
    if (!result) {
      setTrainedModel(null);
      setClassNames([]);
      setModelImageSize(96);
      return;
    }

    setTrainedModel(result.model ?? null);
    setClassNames(result.classNames ?? []);
    setModelImageSize(result.imageSize ?? 96);
  }
  return (
    <div className="container py-4">
      <h1 className="mb-4">KI-Schulprojekt</h1>

      <div className="row g-3">
        <div className="col-lg-5">
          <ProjectPanel
            projectName={projectName}
            onProjectNameChange={setProjectName}
            onAddClass={addClass}
          />

          <div className="card p-3 mb-3">
            <div className="d-flex gap-2 flex-wrap">
              <button
                className="btn btn-outline-secondary"
                onClick={exportProject}
              >
                Projekt exportieren
              </button>

              <label className="btn btn-outline-primary mb-0">
                Projekt importieren
                <input
                  type="file"
                  accept=".json,application/json"
                  onChange={importProject}
                  hidden
                />
              </label>
            </div>
          </div>

          <CameraPanel
            classes={classes}
            onSavePhoto={addImageToClass}
          />

          <TrainingPanel
            classes={classes}
            onModelReady={handleModelReady}
          />

          <PredictionPanel
            model={trainedModel}
            classNames={classNames}
            imageSize={modelImageSize}
          />

          <div className="card p-3 mt-3">
            <h5>Modellstatus</h5>
            <p className="mb-1">
              Modell trainiert: <strong>{trainedModel ? "ja" : "nein"}</strong>
            </p>
            <p className="mb-1">
              Bildgröße: <strong>{modelImageSize}</strong>
            </p>
            <p className="mb-0">
              <strong>{Array.isArray(classNames) ? classNames.join(", ") : "-"}</strong>
            </p>
          </div>
        </div>

        <div className="col-lg-7">
          <ClassList
            classes={classes}
            onDeleteClass={deleteClass}
            onRenameClass={renameClass}
            onDeleteImage={deleteImageFromClass}
          />
        </div>
      </div>
    </div>
  );
}

export default App;