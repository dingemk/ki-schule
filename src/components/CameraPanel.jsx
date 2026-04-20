import { useEffect, useRef, useState } from "react";

function CameraPanel({ classes, onSavePhoto }) {
  const [mode, setMode] = useState("upload");
  const [selectedClassId, setSelectedClassId] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [cameraError, setCameraError] = useState("");
  const [selectedFileNames, setSelectedFileNames] = useState([]);
  const [uploadMessage, setUploadMessage] = useState("");

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);

  useEffect(() => {
    async function startCamera() {
      if (mode !== "camera") {
        stopCamera();
        return;
      }

      try {
        setCameraError("");
        stopCamera();

        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          setCameraError("Dieser Browser unterstützt keine Kamera-API.");
          return;
        }

        const stream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: false,
        });

        streamRef.current = stream;

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch (error) {
        console.error("Kamera konnte nicht gestartet werden:", error);
        setCameraError(
          error.message || "Kamera konnte nicht gestartet werden."
        );
      }
    }

    startCamera();

    return () => {
      stopCamera();
    };
  }, [mode]);

  function stopCamera() {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  }

  function handleFileChange(e) {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    if (!selectedClassId) {
      alert("Bitte zuerst eine Klasse auswählen.");
      e.target.value = "";
      return;
    }

    const fileArray = Array.from(files);
    setSelectedFileNames(fileArray.map((file) => file.name));
    setUploadMessage("");

    fileArray.forEach((file) => {
      const reader = new FileReader();

      reader.onload = () => {
        const imageDataUrl = reader.result;

        if (imageDataUrl) {
          onSavePhoto(selectedClassId, imageDataUrl);
        }
      };

      reader.readAsDataURL(file);
    });

    setUploadMessage(`${fileArray.length} Bild(er) wurden gespeichert.`);
    e.target.value = "";
  }

  function takePhoto() {
    const video = videoRef.current;
    const canvas = canvasRef.current;

    if (!video || !canvas) return;

    const width = video.videoWidth;
    const height = video.videoHeight;

    if (!width || !height) {
      setCameraError("Noch kein Kamerabild verfügbar.");
      return;
    }

    canvas.width = width;
    canvas.height = height;

    const context = canvas.getContext("2d");
    context.drawImage(video, 0, 0, width, height);

    const dataUrl = canvas.toDataURL("image/png");
    setImageUrl(dataUrl);
    setUploadMessage("");
  }

  function handleSave() {
    if (!selectedClassId || !imageUrl) return;

    onSavePhoto(selectedClassId, imageUrl);
    setImageUrl("");
    setUploadMessage("Kamerabild wurde gespeichert.");
  }

  const selectedClassName =
    classes.find((item) => item.id === selectedClassId)?.name || "";

  return (
    <div className="card p-3 mt-3">
      <h5>Bilder erfassen</h5>

      {classes.length === 0 ? (
        <p className="text-muted">Lege zuerst mindestens eine Klasse an.</p>
      ) : (
        <>
          <div className="mb-3">
            <label className="form-label">Klasse auswählen</label>
            <select
              className="form-select"
              value={selectedClassId}
              onChange={(e) => setSelectedClassId(e.target.value)}
            >
              <option value="">Bitte wählen</option>
              {classes.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </div>

          {selectedClassName && (
            <p className="text-success">
              Aktive Klasse: <strong>{selectedClassName}</strong>
            </p>
          )}

          <div className="mb-3">
            <label className="form-label">Modus auswählen</label>

            <div className="form-check">
              <input
                className="form-check-input"
                type="radio"
                name="mode"
                id="modeUpload"
                value="upload"
                checked={mode === "upload"}
                onChange={() => {
                  setMode("upload");
                  setImageUrl("");
                  setCameraError("");
                }}
              />
              <label className="form-check-label" htmlFor="modeUpload">
                Datei hochladen
              </label>
            </div>

            <div className="form-check">
              <input
                className="form-check-input"
                type="radio"
                name="mode"
                id="modeCamera"
                value="camera"
                checked={mode === "camera"}
                onChange={() => {
                  setMode("camera");
                  setSelectedFileNames([]);
                  setUploadMessage("");
                }}
              />
              <label className="form-check-label" htmlFor="modeCamera">
                Kamera
              </label>
            </div>
          </div>

          {mode === "upload" && (
            <div className="mb-3">
              <label className="form-label">Bilddateien auswählen</label>
              <input
                type="file"
                accept="image/*"
                multiple
                className="form-control"
                onChange={handleFileChange}
                disabled={!selectedClassId}
              />

              {selectedFileNames.length > 0 && (
                <div className="mt-2">
                  <p className="mb-1">Ausgewählte Dateien:</p>
                  <ul className="mb-0">
                    {selectedFileNames.map((name, index) => (
                      <li key={index}>{name}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {mode === "camera" && (
            <div className="mb-3">
              {cameraError && (
                <div className="alert alert-danger">{cameraError}</div>
              )}

              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-100 rounded border mb-3"
                style={{ maxHeight: "400px", objectFit: "cover" }}
              />

              <button
                type="button"
                className="btn btn-success"
                onClick={takePhoto}
                disabled={!selectedClassId}
              >
                Foto aufnehmen
              </button>
            </div>
          )}

          <canvas ref={canvasRef} style={{ display: "none" }} />

          {imageUrl && (
            <div className="mb-3">
              <h6>Vorschau</h6>
              <img
                src={imageUrl}
                alt="Vorschau"
                className="img-fluid rounded border"
              />
            </div>
          )}

          {mode === "camera" && imageUrl && (
            <button
              type="button"
              className="btn btn-success"
              onClick={handleSave}
              disabled={!selectedClassId}
            >
              Bild zur Klasse speichern
            </button>
          )}

          {uploadMessage && (
            <div className="alert alert-info mt-3 mb-0">{uploadMessage}</div>
          )}
        </>
      )}
    </div>
  );
}

export default CameraPanel;