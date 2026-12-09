import { useState } from "react";

import { Download } from "lucide-react";

import type { Game } from "../../../types/game";

import ExportGameDialog from "./ExportGameDialog";

interface ExportGameButtonProps {
  game: Game;
  compact?: boolean;
}

export default function ExportGameButton({
  game,
  compact = false,
}: ExportGameButtonProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        className="sf-button"
        title="Export game"
        aria-label={`Export ${game.title}`}
        onClick={(event) => {
          event.stopPropagation();
          setOpen(true);
        }}
      >
        <Download size={17} />

        {!compact && "Export"}
      </button>

      {open && <ExportGameDialog game={game} onClose={() => setOpen(false)} />}
    </>
  );
}
