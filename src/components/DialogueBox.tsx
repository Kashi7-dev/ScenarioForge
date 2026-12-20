import { useId, useState } from "react";
import { ChevronDown, MessageSquareText } from "lucide-react";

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
    <section
      className={`dialogue-box ${expanded ? "is-expanded" : "is-collapsed"}`}
    >
      <button
        type="button"
        className="dialogue-header"
        onClick={toggleDialogue}
        aria-expanded={expanded}
        aria-controls={descriptionId}
      >
        <span className="dialogue-icon" aria-hidden="true">
          <MessageSquareText size={18} />
        </span>

        <span className="dialogue-heading">
          <span className="dialogue-label">TÌNH HUỐNG · {sceneId}</span>

          <span className="dialogue-title">{title}</span>
        </span>

        <span className="dialogue-toggle" aria-hidden="true">
          <ChevronDown className="dialogue-chevron" size={20} />
        </span>
      </button>

      <div
        id={descriptionId}
        className="dialogue-body"
        aria-hidden={!expanded}
        inert={!expanded}
      >
        <div className="dialogue-body-inner">
          <p>{description}</p>
        </div>
      </div>
    </section>
  );
}
