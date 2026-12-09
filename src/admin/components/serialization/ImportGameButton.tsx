import { useState } from "react";

import { useNavigate } from "react-router-dom";

import { Upload } from "lucide-react";

import ImportGameDialog from "./ImportGameDialog";

export default function ImportGameButton() {
  const [open, setOpen] = useState(false);

  const navigate = useNavigate();

  return (
    <>
      <button type="button" className="sf-button" onClick={() => setOpen(true)}>
        <Upload size={18} />
        Import Game
      </button>

      {open && (
        <ImportGameDialog
          onClose={() => setOpen(false)}
          onImported={(result) => {
            setOpen(false);

            navigate(`/admin/games/${encodeURIComponent(result.gameId)}`);
          }}
        />
      )}
    </>
  );
}
