function ClassItem({ item, onDelete, onRename, onDeleteImage }) {

    const imageCount = item.images ? item.images.length : 0;
    const quality = getQualityInfo(imageCount);

    function getQualityInfo(count) {
        if (count < 5) {
            return { text: "Zu wenig Daten", color: "danger" };
        }
        if (count < 10) {
            return { text: "Okay", color: "warning" };
        }
        return { text: "Gut", color: "success" };
    }


    return (
        <div className="border rounded p-3 mb-3">
            <div className="d-flex gap-2 mb-2">
                <input
                    className="form-control"
                    value={item.name}
                    onChange={(e) => onRename(item.id, e.target.value)}
                />

                <button
                    className="btn btn-danger"
                    onClick={() => onDelete(item.id)}
                >
                    Löschen
                </button>
            </div>

            <div className="mb-2">
                <p className="mb-1">Bilder: {imageCount}</p>

                <span className={`badge bg-${quality.color}`}>
                    {quality.text}
                </span>
            </div>

            {item.images && item.images.length > 0 ? (
                <div className="d-flex flex-wrap gap-3">
                    {item.images.map((image, index) => (
                        <div key={index} className="text-center">
                            <img
                                src={image}
                                alt={`${item.name} ${index + 1}`}
                                style={{
                                    width: "100px",
                                    height: "100px",
                                    objectFit: "cover",
                                    display: "block",
                                }}
                                className="rounded border mb-2"
                            />

                            <button
                                className="btn btn-sm btn-outline-danger"
                                onClick={() => onDeleteImage(item.id, index)}
                            >
                                Bild löschen
                            </button>
                        </div>
                    ))}
                </div>
            ) : (
                <p className="text-muted">Noch keine Bilder gespeichert.</p>
            )}
        </div>
    );
}

export default ClassItem;