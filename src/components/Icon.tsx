import React from "react";

interface IconProps {
  name: string; // e.g., "gear-fill" or "gear-light"
  size?: string;
  className?: string;
}

export const Icon: React.FC<IconProps> = ({ name, size = "16px", className = "" }) => {
  // Since your folders are directly under public/fill and public/light:
  const folder = name.endsWith("-light") ? "light" : "fill";

  return (
    <span
      className={`svg-icon ${className}`}
      style={
        {
          // Removed the extra "/assets" since the folders are directly in public/
          "--icon": `url('./${folder}/${name}.svg')`,
          width: size,
          height: size,
          display: "inline-block",
          minWidth: size,
          minHeight: size,
          flexShrink: 0,
        } as React.CSSProperties
      }
    />
  );
};