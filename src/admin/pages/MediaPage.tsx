import MediaLibrary from "../components/media/MediaLibrary";

export default function MediaPage() {
  return (
    <div className="admin-page media-page">
      <header className="media-page-header">
        <span className="media-page-eyebrow">ASSET MANAGEMENT</span>

        <h1>Media Library</h1>

        <p>Manage images and videos for your interactive games.</p>
      </header>

      <MediaLibrary />
    </div>
  );
}
