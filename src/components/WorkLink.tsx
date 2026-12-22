"use client";

import type { ReactNode } from "react";
import { Link } from "@/i18n/navigation";
import { go, playable } from "@/lib/go";

/** A link to Work that plays its story on the way, where there is one. */
export default function WorkLink(props: {
  className: string;
  children: ReactNode;
}) {
  return (
    <Link
      {...props}
      href={{ pathname: "/", hash: "work" }}
      data-blink
      onClick={(e) => {
        const special = e.ctrlKey || e.metaKey || e.shiftKey || e.altKey;
        if (special || !playable()) return;
        e.preventDefault();
        // The Tab key goes on from there, as after any link within a page.
        document.getElementById("work")!.focus({ preventScroll: true });
        go("frames");
      }}
    />
  );
}
