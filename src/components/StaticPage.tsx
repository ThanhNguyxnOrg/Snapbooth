import { MAX_ROLLS } from "../galleryDb";
import { REPO_URL } from "../presets";

export function StaticPage({ kind }: { kind: "faq" | "privacy" | "contact" }) {
  if (kind === "privacy") {
    return (
      <article className="editorial-page">
        <p className="eyebrow">Privacy</p>
        <h1>Your photos stay on this device unless you share them.</h1>
        <p>
          Snapbooth processes camera captures, imported photos, filters, and exports in your browser with
          zero third-party analytics or external font tracking. The current roll is kept in this tab’s
          session storage so it can be restored after a reload.
        </p>
        <p>
          Developing a roll automatically saves its source photos and the finished PNG in this browser’s
          Gallery (IndexedDB). The Gallery keeps the latest {MAX_ROLLS} rolls, removing the oldest as new
          ones are saved. Delete a roll in Gallery, or clear this site’s data in your browser settings to
          remove all locally stored rolls.
        </p>
        <p>
          Share QR asks before uploading the finished PNG to tmpfiles.org. Anyone with the link or QR code
          can download it for about 60 minutes. Cancel to skip the upload.
        </p>
        <p>
          Camera access is requested by the browser and can be revoked in browser settings. Uploaded files are read
          locally through the File API.
        </p>
      </article>
    );
  }

  if (kind === "contact") {
    return (
      <article className="editorial-page">
        <p className="eyebrow">Contact</p>
        <h1>Write or report.</h1>
        <div className="contact-grid">
          <a href="mailto:274720769+RealThanhNguyxn@users.noreply.github.com">
            <span>Write</span>
            <strong>Send a note</strong>
            <small>Use email for product questions or ownership updates.</small>
          </a>
          <a href={`${REPO_URL}/issues`} target="_blank" rel="noreferrer">
            <span>Report</span>
            <strong>Open an issue</strong>
            <small>Use GitHub Issues for bugs or feature requests.</small>
          </a>
        </div>
      </article>
    );
  }

  return (
    <article className="editorial-page">
      <p className="eyebrow">FAQ</p>
      <h1>Small answers for a fast booth.</h1>
      {[
        ["Is this free?", "Yes. The app is client-side and has no account wall."],
        ["Where do my photos go?", "They stay in your browser unless you choose the temporary QR share flow."],
        ["Can I use a phone?", "Yes. The layout, controls, and shutter bar are designed for mobile capture."],
        ["Why did the camera fail?", "Browsers require camera permission and usually HTTPS, except localhost during development."],
        ["Can I upload instead?", "Yes. Upload one or more images and Snapbooth fills the remaining frames."]
      ].map(([question, answer], index) => (
        <details key={question}>
          <summary>
            <span>{String(index + 1).padStart(2, "0")}</span>
            {question}
          </summary>
          <p>{answer}</p>
        </details>
      ))}
    </article>
  );
}
