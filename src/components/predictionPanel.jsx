import { useRef, useState, useEffect } from "react";
import { predictImage } from "../services/trainingService";

function PredictionPanel({ model, classNames, imageSize }) {
  const [mode, setMode] = useState("upload");
  const [imageUrl, setImageUrl] = useState("");
  const [results, setResults] = useState([]);
  const [isPredicting, setIsPredicting] = useState(false);
  const [error, setError] = useState("");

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
        setError("");
        stopCamera();

        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          setError("Dieser Browser unterstützt keine Kamera-API.");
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
      } catch (err) {
        console.error(err);
        setError(err.message || "Kamera konnte nicht gestartet werden.");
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
    const file = e.target.files && e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      setImageUrl(reader.result);
      setResults([]);
      setError("");
    };
    reader.readAsDataURL(file);

    e.target.value = "";
  }

  function takePhoto() {
    const video = videoRef.current;
    const canvas = canvasRef.current;

    if (!video || !canvas) return;

    const width = video.videoWidth;
    const height = video.videoHeight;

    if (!width || !height) {
      setError("Noch kein Kamerabild verfügbar.");
      return;
    }

    canvas.width = width;
    canvas.height = height;

    const context = canvas.getContext("2d");
    context.drawImage(video, 0, 0, width, height);

    const dataUrl = canvas.toDataURL("image/png");
    setImageUrl(dataUrl);
    setResults([]);
    setError("");
  }

  async function handlePredict() {
    if (!model) {
      setError("Es ist noch kein Modell trainiert.");
      return;
    }

    if (!imageUrl) {
      setError("Bitte zuerst ein Testbild auswählen oder aufnehmen.");
      return;
    }

    try {
      setIsPredicting(true);
      setError("");

      const predictionResults = await predictImage(
        model,
        imageUrl,
        classNames,
        imageSize
      );

      setResults(predictionResults);
    } catch (err) {
      console.error(err);
      setError(err.message || "Vorhersage fehlgeschlagen.");
    } finally {
      setIsPredicting(false);
    }
  }

  return (
    <div className="card p-3 mt-3">
      <h5>Modell testen</h5>

      {!model ? (
        <p className="text-muted">
          Trainiere zuerst ein Modell, bevor du Vorhersagen testest.
        </p>
      ) : (
        <>
          <div className="mb-3">
            <label className="form-label">Modus auswählen</label>

            <div className="form-check">
              <input
                className="form-check-input"
                type="radio"
                name="predictionMode"
                id="predictionUpload"
                value="upload"
                checked={mode === "upload"}
                onChange={() => {
                  setMode("upload");
                  setImageUrl("");
                  setResults([]);
                  setError("");
                }}
              />
              <label className="form-check-label" htmlFor="predictionUpload">
                Datei hochladen
              </label>
            </div>

            <div className="form-check">
              <input
                className="form-check-input"
                type="radio"
                name="predictionMode"
                id="predictionCamera"
                value="camera"
                checked={mode === "camera"}
                onChange={() => {
                  setMode("camera");
                  setImageUrl("");
                  setResults([]);
                  setError("");
                }}
              />
              <label className="form-check-label" htmlFor="predictionCamera">
                Kamera
              </label>
            </div>
          </div>

          {mode === "upload" && (
            <div className="mb-3">
              <label className="form-label">Testbild auswählen</label>
              <input
                type="file"
                accept="image/*"
                className="form-control"
                onChange={handleFileChange}
              />
            </div>
          )}

          {mode === "camera" && (
            <div className="mb-3">
              {error && (
                <div className="alert alert-danger">{error}</div>
              )}

              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-100 rounded border mb-3"
                style={{ maxHeight: "300px", objectFit: "cover" }}
              />

              <button
                type="button"
                className="btn btn-success"
                onClick={takePhoto}
              >
                Testfoto aufnehmen
              </button>
            </div>
          )}

          <canvas ref={canvasRef} style={{ display: "none" }} />

          {imageUrl && (
            <div className="mb-3">
              <h6>Testbild</h6>
              <img
                src={imageUrl}
                alt="Testbild"
                className="img-fluid rounded border"
              />
            </div>
          )}

          <button
            className="btn btn-primary"
            onClick={handlePredict}
            disabled={!model || !imageUrl || isPredicting}
          >
            {isPredicting ? "Vorhersage läuft..." : "Vorhersage starten"}
          </button>

          {error && mode === "upload" && (
            <div className="alert alert-danger mt-3">{error}</div>
          )}

          {results.length > 0 && (
            <div className="mt-3">
              <h6>Ergebnis</h6>

              <div className="alert alert-success">
                Vermutlich: <strong>{results[0].className}</strong> (
                {(results[0].probability * 100).toFixed(1)}%)
              </div>

              <div className="table-responsive">
                <table className="table table-sm table-striped">
                  <thead>
                    <tr>
                      <th>Klasse</th>
                      <th>Wahrscheinlichkeit</th>
                    </tr>
                  </thead>
                  <tbody>
                    {results.map((item) => (
                      <tr key={item.className}>
                        <td>{item.className}</td>
                        <td>{(item.probability * 100).toFixed(1)}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default PredictionPanel;