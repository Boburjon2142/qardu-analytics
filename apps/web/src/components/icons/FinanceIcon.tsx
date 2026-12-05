import * as React from "react";
import { IconBase } from "./IconBase";

export function FinanceIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <IconBase {...props}>
      <path d="M17 7V5.2A1.2 1.2 0 0 0 15.5 4L5 6.6A2.6 2.6 0 0 0 3 9.1" />
      <path d="M3 9.1A2.1 2.1 0 0 0 5.1 7H19a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9.1Z" />
      <path d="M21 11.5h-4a2 2 0 0 0 0 4h4" />
    </IconBase>
  );
}
