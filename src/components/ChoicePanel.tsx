import type { GameChoice } from "../types/game";

interface ChoicePanelProps {
  choices: GameChoice[];
  onChoose: (choiceId: string) => void;
}

export default function ChoicePanel({ choices, onChoose }: ChoicePanelProps) {
  return (
    <div className="choices-container">
      <h3>Bạn sẽ làm gì?</h3>

      {choices.map((choice, index) => (
        <button
          key={choice.id}
          className="choice-button"
          onClick={() => onChoose(choice.id)}
        >
          <span className="choice-letter">
            {String.fromCharCode(65 + index)}
          </span>

          <span>{choice.text}</span>
        </button>
      ))}
    </div>
  );
}
