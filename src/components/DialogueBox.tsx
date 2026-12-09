import { useId, useState } from "react";

import "../styles/DialogueBox.css";

interface DialogueBoxProps {
  sceneId: string;
  title: string;
  description: string;
}

export default function DialogueBox({
  sceneId,
  title,
  description,
}: DialogueBoxProps) {
  const [expanded, setExpanded] = useState(true);

  const descriptionId = useId();

  function toggleDialogue() {
    setExpanded((previous) => !previous);
  }

  return (
    <div
      className={`dialogue-box ${expanded ? "is-expanded" : "is-collapsed"}`}
    >
      <button
        type="button"
        className="dialogue-header"
        onClick={toggleDialogue}
        aria-expanded={expanded}
        aria-controls={descriptionId}
      >
        <span className="dialogue-heading">
          <span className="dialogue-label">TÌNH HUỐNG · {sceneId}</span>

          <span className="dialogue-title">{title}</span>
        </span>

        <span className="dialogue-toggle">
          <span className="dialogue-toggle-label">
            {expanded ? "Thu gọn" : "Mở rộng"}
          </span>

          <svg
            className="dialogue-chevron"
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="m6 9 6 6 6-6" />
          </svg>
        </span>
      </button>

      <div id={descriptionId} className="dialogue-body" aria-hidden={!expanded}>
        <div className="dialogue-body-inner">
          <p>{description}</p>
        </div>
      </div>
    </div>
  );
}
