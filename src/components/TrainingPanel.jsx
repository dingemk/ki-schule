import { useState } from "react";
import { trainModel } from "../services/trainingService";
import * as tf from "@tensorflow/tfjs";

function TrainingPanel({ classes, onModelReady }) {
  const [isTraining, setIsTraining] = useState(false);
  const [status, setStatus] = useState("");
  const [epochLogs, setEpochLogs] = useState([]);
  const [error, setError] = useState("");

  const [epochs, setEpochs] = useState(15);
  const [imageSize, setImageSize] = useState(96);
  const [validationSplit, setValidationSplit] = useState(0.1);
  const [showSettings, setShowSettings] = useState(false);
  const [currentEpoch, setCurrentEpoch] = useState(0);
  const [totalEpochs, setTotalEpochs] = useState(0);

 async function handleTrain() {
  try {
    setError("");
    setStatus("Training läuft...");
    setEpochLogs([]);
    setIsTraining(true);

    // 🔥 GPU / Speicher reset
    tf.disposeVariables();
    tf.engine().reset();

    onModelReady(null);

    setCurrentEpoch(0);
    setTotalEpochs(epochs);

    await new Promise((r) => setTimeout(r, 50));
      const result = await trainModel(classes, {
        imageSize,
        epochs,
        validationSplit,
        onEpochEnd: (epoch, logs) => {
          const entry = {
            epoch: epoch + 1,
            loss: logs?.loss,
            accuracy: logs?.acc ?? logs?.accuracy,
            valLoss: logs?.val_loss,
            valAccuracy: logs?.val_acc ?? logs?.val_accuracy,
          };

          console.log("EPOCH PANEL:", entry);

          setCurrentEpoch(epoch + 1);
          setEpochLogs((prev) => [...prev, entry]);
        },
      });

      onModelReady(result);
      setStatus("Training abgeschlossen.");
    } catch (err) {
      console.error(err);
      setError(err.message || "Training fehlgeschlagen.");
      setStatus("");
    } finally {
      setIsTraining(false);
    }
  }

  return (
    <div className="card p-3 mt-3">
      <h5>KI-Modell trainieren</h5>

      <p className="text-muted">
        Trainiert ein kleines lokales Bildklassifikationsmodell im Browser.
      </p>

      <button
        className="btn btn-outline-secondary btn-sm mb-3"
        onClick={() => setShowSettings(!showSettings)}
      >
        ⚙ Einstellungen {showSettings ? "ausblenden" : "anzeigen"}
      </button>

      {showSettings && (
        <div className="card p-3 mb-3 bg-light">
          <div className="row g-2">
            <div className="col-md-4">
              <label className="form-label">Epochen</label>
              <select
                className="form-select"
                value={epochs}
                onChange={(e) => setEpochs(Number(e.target.value))}
              >
                <option value={5}>5</option>
                <option value={10}>10</option>
                <option value={15}>15</option>
                <option value={20}>20</option>
              </select>
            </div>

            <div className="col-md-4">
              <label className="form-label">Bildgröße</label>
              <select
                className="form-select"
                value={imageSize}
                onChange={(e) => setImageSize(Number(e.target.value))}
              >
                <option value={64}>64 px</option>
                <option value={96}>96 px</option>
                <option value={128}>128 px</option>
              </select>
            </div>

            <div className="col-md-4">
              <label className="form-label">Validierung</label>
              <select
                className="form-select"
                value={validationSplit}
                onChange={(e) => setValidationSplit(Number(e.target.value))}
              >
                <option value={0.1}>10 %</option>
                <option value={0.2}>20 %</option>
                <option value={0.3}>30 %</option>
              </select>
            </div>
          </div>
        </div>
      )}

      <button
        className="btn btn-primary"
        onClick={handleTrain}
        disabled={isTraining}
      >
        {isTraining ? "Training läuft..." : "Training starten"}
      </button>

      {isTraining && (
        <div className="mt-3">
          <p className="mb-2">
            Epoche <strong>{currentEpoch}</strong> von <strong>{totalEpochs}</strong>
          </p>

          <div className="progress">
            <div
              className="progress-bar"
              role="progressbar"
              style={{
                width: `${totalEpochs > 0 ? (currentEpoch / totalEpochs) * 100 : 0}%`,
              }}
              aria-valuenow={currentEpoch}
              aria-valuemin="0"
              aria-valuemax={totalEpochs}
            >
              {totalEpochs > 0
                ? `${Math.round((currentEpoch / totalEpochs) * 100)}%`
                : "0%"}
            </div>
          </div>
        </div>
      )}

      {status && <p className="mt-3 mb-2">{status}</p>}
      {error && <div className="alert alert-danger mt-3">{error}</div>}

      {epochLogs.length > 0 && (
        <div className="mt-3">
          <h6>Trainingsverlauf</h6>

          <div className="table-responsive">
            <table
              key={epochLogs.length}
              className="table table-sm table-striped align-middle mb-0"
            >
              <thead>
                <tr>
                  <th>Epoche</th>
                  <th>Loss</th>
                  <th>Accuracy</th>
                  <th>Val Loss</th>
                  <th>Val Accuracy</th>
                </tr>
              </thead>
              <tbody>
                {epochLogs.map((item) => (
                  <tr key={item.epoch}>
                    <td>{item.epoch}</td>
                    <td>{item.loss != null ? item.loss.toFixed(4) : "-"}</td>
                    <td>
                      {item.accuracy != null
                        ? `${(item.accuracy * 100).toFixed(1)}%`
                        : "-"}
                    </td>
                    <td>{item.valLoss != null ? item.valLoss.toFixed(4) : "-"}</td>
                    <td>
                      {item.valAccuracy != null
                        ? `${(item.valAccuracy * 100).toFixed(1)}%`
                        : "-"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

export default TrainingPanel;