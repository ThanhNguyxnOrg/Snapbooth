import { useCallback, useEffect, useState } from "react";
import { Download, History, RotateCcw, Trash2, X } from "lucide-react";
import { deleteRoll, getAllRolls } from "../galleryDb";
import type { SavedRoll } from "../galleryDb";
import { ConfirmDialog } from "./ConfirmDialog";

export function GalleryView({
  onBack,
  onStartNew
}: {
  onBack: () => void;
  onStartNew: () => void;
}) {
  const [rolls, setRolls] = useState<SavedRoll[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedRoll, setSelectedRoll] = useState<SavedRoll | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  const loadGallery = useCallback(async () => {
    try {
      const data = await getAllRolls();
      setRolls(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadGallery();
  }, [loadGallery]);

  const confirmDelete = async () => {
    if (!pendingDeleteId) return;
    const id = pendingDeleteId;
    setPendingDeleteId(null);
    try {
      await deleteRoll(id);
      if (selectedRoll?.id === id) {
        setSelectedRoll(null);
      }
      void loadGallery();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDownload = (roll: SavedRoll, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const anchor = document.createElement("a");
    anchor.href = roll.image;
    anchor.download = `snapbooth_${roll.layout.toLowerCase()}_${roll.frame.toLowerCase()}_${roll.id.replace(/[: -]/g, "_")}.png`;
    anchor.click();
  };

  return (
    <section className="editorial-page gallery-page">
      <div className="page-bar">
        <button type="button" className="btn btn-ghost" onClick={onBack}>
          Back to studio
        </button>
        <span>Darkroom archive</span>
      </div>

      <div className="gallery-header">
        <div>
          <h1>Gallery</h1>
          <p className="eyebrow">Locally developed strips in this browser</p>
        </div>
        <button type="button" className="btn btn-secondary" onClick={onStartNew}>
          <RotateCcw size={15} />
          New Session
        </button>
      </div>

      {loading ? (
        <div className="gallery-status" role="status">
          Loading your developed rolls…
        </div>
      ) : rolls.length === 0 ? (
        <div className="gallery-empty">
          <History size={40} aria-hidden="true" />
          <h2>Your darkroom is empty</h2>
          <p>
            Strips you develop and customize in the print room are archived here automatically.
          </p>
          <button type="button" className="btn btn-primary" onClick={onBack}>
            Capture some poses
          </button>
        </div>
      ) : (
        <div className="gallery-grid">
          {rolls.map((roll) => (
            <article key={roll.id} className="gallery-card">
              <button
                type="button"
                className="gallery-thumb-btn"
                onClick={() => setSelectedRoll(roll)}
                aria-label={`Inspect ${roll.caption || "Untitled"} strip`}
              >
                <img src={roll.image} alt={roll.caption || "Developed photo strip"} />
              </button>
              <div className="gallery-card-meta">
                <span className="gallery-timestamp">{roll.timestamp}</span>
                <strong className="gallery-caption">{roll.caption || "Untitled"}</strong>
                <div className="gallery-card-actions">
                  <button
                    type="button"
                    className="gallery-action-btn"
                    onClick={(e) => handleDownload(roll, e)}
                  >
                    <Download size={13} /> Save
                  </button>
                  <button
                    type="button"
                    className="gallery-action-btn gallery-action-danger"
                    onClick={(e) => {
                      e.stopPropagation();
                      setPendingDeleteId(roll.id);
                    }}
                    aria-label="Delete roll"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {selectedRoll ? (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Developed strip preview"
        >
          <button
            type="button"
            className="modal-scrim"
            aria-label="Close developed strip preview"
            onClick={() => setSelectedRoll(null)}
          />
          <div className="gallery-lightbox">
            <button
              type="button"
              className="btn btn-ghost gallery-lightbox-close"
              onClick={() => setSelectedRoll(null)}
              aria-label="Close preview"
            >
              <X size={18} />
            </button>
            <img
              src={selectedRoll.image}
              alt={selectedRoll.caption || "Developed photo strip"}
              className="gallery-lightbox-img"
            />
            <div className="gallery-lightbox-actions">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => handleDownload(selectedRoll)}
              >
                <Download size={15} /> Download PNG
              </button>
              <button
                type="button"
                className="btn btn-danger"
                onClick={() => setPendingDeleteId(selectedRoll.id)}
              >
                <Trash2 size={15} /> Delete
              </button>
            </div>
          </div>
        </div>
      ) : null}

      <ConfirmDialog
        open={Boolean(pendingDeleteId)}
        title="Delete developed roll?"
        message="This removes the saved source photos and finished PNG from your browser's local Gallery."
        confirmLabel="Delete roll"
        tone="danger"
        onConfirm={() => void confirmDelete()}
        onCancel={() => setPendingDeleteId(null)}
      />
    </section>
  );
}
