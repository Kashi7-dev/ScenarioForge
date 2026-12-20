import "../styles/ResponsiveInspector.css";

interface ResponsiveInspectorProps {
  width: number;
  height: number;
}

const BREAKPOINTS = [
  { name: "XS", min: 0, max: 479 },
  { name: "SM", min: 480, max: 639 },
  { name: "MD", min: 640, max: 767 },
  { name: "LG", min: 768, max: 1023 },
  { name: "XL", min: 1024, max: 1279 },
  { name: "2XL", min: 1280, max: Infinity },
];

export default function ResponsiveInspector({
  width,
  height,
}: ResponsiveInspectorProps) {
  const currentBreakpoint = BREAKPOINTS.find(
    (item) => width >= item.min && width <= item.max,
  );

  return (
    <div className="sf-responsive-inspector">
      <div className="sf-responsive-inspector-main">
        <span className="sf-responsive-label">RESPONSIVE BREAKPOINT</span>

        <strong className="sf-responsive-current">
          {currentBreakpoint?.name ?? "UNKNOWN"}
        </strong>
      </div>

      <div className="sf-responsive-dimensions">
        <span>{width}px</span>
        <span>×</span>
        <span>{height}px</span>
      </div>

      <div className="sf-responsive-breakpoint-track">
        {BREAKPOINTS.map((breakpoint) => (
          <div
            key={breakpoint.name}
            className={`sf-breakpoint-item ${
              currentBreakpoint?.name === breakpoint.name ? "active" : ""
            }`}
            title={`${breakpoint.name}: ${
              breakpoint.max === Infinity
                ? `${breakpoint.min}px and above`
                : `${breakpoint.min}px - ${breakpoint.max}px`
            }`}
          >
            {breakpoint.name}
          </div>
        ))}
      </div>
    </div>
  );
}
