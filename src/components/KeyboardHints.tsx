import { useState } from "react";
import { Keyboard, X } from "lucide-react";
import { useKeyboardPreference } from "../hooks/useKeyboardPreference";
import "../styles/KeyboardHints.css";

export default function KeyboardHints() {
  const [isOpen, setIsOpen] = useState(false);
  const keyboardPreference = useKeyboardPreference();

  const shortcuts = [
    {
      key: "Space",
      description: "Phát / Tạm dừng",
    },
    {
      key: "← / →",
      description: "Tua video 5 giây",
    },
    {
      key: "↑ / ↓",
      description: "Điều chỉnh âm lượng",
    },
    {
      key: "M",
      description: "Bật / Tắt âm thanh",
    },
    {
      key: "A / B / C...",
      description: "Chọn phương án",
    },
    {
      key: "R",
      description: "Xem lại video",
    },
    {
      key: "F",
      description: "Toàn màn hình",
    },
  ];

  return (
    <div className="keyboard-hints">
      <button
        type="button"
        className="keyboard-hints-button"
        aria-label="Hướng dẫn phím tắt"
        aria-expanded={isOpen}
        aria-controls="keyboard-hints-panel"
        onClick={() => {
          setIsOpen((previous) => !previous);
        }}
      >
        <Keyboard size={19} />
      </button>

      {isOpen && (
        <section
          id="keyboard-hints-panel"
          className="keyboard-hints-panel"
          aria-label="Danh sách phím tắt"
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              setIsOpen(false);
            }
          }}
        >
          <div className="keyboard-hints-header">
            <strong>Phím tắt</strong>

            <button
              type="button"
              className="keyboard-hints-close"
              aria-label="Đóng hướng dẫn"
              onClick={() => setIsOpen(false)}
            >
              <X size={17} />
            </button>
          </div>

          {/* NEW: Keyboard Preference */}

          <label className="keyboard-preference">
            <input
              type="checkbox"
              checked={keyboardPreference.enabled}
              onChange={(event) => {
                keyboardPreference.setEnabled(event.target.checked);
              }}
            />

            <span>Bật phím tắt trò chơi</span>
          </label>

          {/* END: Keyboard Preference */}

          <div className="keyboard-hints-list">
            {shortcuts.map((shortcut) => (
              <div key={shortcut.key} className="keyboard-hints-row">
                <span>{shortcut.description}</span>

                <kbd>{shortcut.key}</kbd>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
