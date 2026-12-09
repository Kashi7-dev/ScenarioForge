interface SceneAnnouncerProps {
  message: string;
}

export default function SceneAnnouncer({ message }: SceneAnnouncerProps) {
  return (
    <div
      className="sr-only"
      role="status"
      aria-live="polite"
      aria-atomic="true"
    >
      {message}
    </div>
  );
}
