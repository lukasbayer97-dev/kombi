import { useId } from "react";

export type PatternName = "solid" | "striped" | "checked" | "printed";

/**
 * A pattern layer for the illustrations. Render it inside a group that is
 * clipped to the silhouette; folds and shading go on top.
 */
export function FabricPattern({ name = "solid", color = "white", view, placed }: {
  name?: PatternName;
  color?: string;
  view: "front" | "back" | "side";
  /** Tops: horizontal stripes and one print on the chest. Otherwise vertical stripes and an all-over print. */
  placed: boolean;
}) {
  const id = useId();
  if (name === "solid") return null;
  if (name === "printed" && placed) {
    if (view !== "front") return null;
    return (
      <g fill={color}>
        <circle cx="100" cy="98" r="17" />
        <path d="M72,124 L128,124 L128,128 L72,128 Z M80,133 L120,133 L120,136 L80,136 Z" />
      </g>
    );
  }
  return (
    <>
      <defs>
        {name === "striped" && (placed
          ? <pattern id={id} width="10" height="11" y="4" patternUnits="userSpaceOnUse"><rect width="10" height="3.6" fill={color} /></pattern>
          : <pattern id={id} width="8" height="10" patternUnits="userSpaceOnUse"><rect width="0.9" height="10" fill={color} fillOpacity="0.7" /></pattern>)}
        {name === "checked" && (
          <pattern id={id} width="22" height="22" x="4" patternUnits="userSpaceOnUse">
            <rect width="9" height="22" fill={color} fillOpacity="0.38" />
            <rect width="22" height="9" fill={color} fillOpacity="0.38" />
            <rect x="15" width="1" height="22" fill={color} fillOpacity="0.55" />
            <rect y="15" width="22" height="1" fill={color} fillOpacity="0.55" />
          </pattern>
        )}
        {name === "printed" && (
          <pattern id={id} width="14" height="14" patternUnits="userSpaceOnUse">
            <circle cx="4" cy="4" r="1.7" fill={color} />
            <circle cx="11" cy="11" r="1.7" fill={color} />
          </pattern>
        )}
      </defs>
      <rect width="200" height="310" fill={`url(#${id})`} />
    </>
  );
}
