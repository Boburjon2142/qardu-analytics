import * as React from "react";
import { IconBase } from "./IconBase";

export function SportsIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <IconBase {...props}>
      <path d="M7 4h10v5a5 5 0 0 1-10 0V4Z" />
      <path d="M7 6H4v1.5A3.5 3.5 0 0 0 7.5 11M17 6h3v1.5a3.5 3.5 0 0 1-3.5 3.5" />
      <path d="M12 14v4M8 21h8M9.5 21c0-1.7 1.1-3 2.5-3s2.5 1.3 2.5 3" />
    </IconBase>
  );
}
