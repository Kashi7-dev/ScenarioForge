import { Search } from "lucide-react";

import type { MediaFilter } from "../../types/media";

interface MediaToolbarProps {
  search: string;
  filter: MediaFilter;
  resultCount: number;

  onSearchChange: (value: string) => void;

  onFilterChange: (value: MediaFilter) => void;
}

const filters: {
  value: MediaFilter;
  label: string;
}[] = [
  { value: "all", label: "All Media" },
  { value: "image", label: "Images" },
  { value: "video", label: "Videos" },
];

export default function MediaToolbar({
  search,
  filter,
  resultCount,
  onSearchChange,
  onFilterChange,
}: MediaToolbarProps) {
  return (
    <div className="media-toolbar">
      <div className="media-search">
        <Search size={19} />

        <input
          type="search"
          value={search}
          placeholder="Search media..."
          aria-label="Search media"
          onChange={(event) => onSearchChange(event.target.value)}
        />
      </div>

      <div className="media-filters" aria-label="Filter media">
        {filters.map((item) => (
          <button
            key={item.value}
            type="button"
            className={
              filter === item.value
                ? "media-filter-button is-active"
                : "media-filter-button"
            }
            aria-pressed={filter === item.value}
            onClick={() => onFilterChange(item.value)}
          >
            {item.label}
          </button>
        ))}
      </div>

      <span className="media-result-count">{resultCount} result(s)</span>
    </div>
  );
}
