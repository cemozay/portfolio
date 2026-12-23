"use client";

import type { ComponentProps } from "react";
import type { AppId } from "@/data/site";
import { Link } from "@/i18n/navigation";
import { go, goTo, playable } from "@/lib/go";

/**
 * A link to the top of the main page or to one of its sections. On that page it
 * goes there without running through everything in between, or plays an app's
 * story on the way.
 */
export default function PlaceLink({
  place,
  plays,
  ...props
}: Omit<ComponentProps<typeof Link>, "href" | "onClick"> & {
  place: "top" | "work" | "about";
  plays?: AppId;
}) {
  return (
    <Link
      {...props}
      href={place === "top" ? "/" : { pathname: "/", hash: place }}
      onClick={(e) => {
        const special = e.ctrlKey || e.metaKey || e.shiftKey || e.altKey;
        if (special || !document.getElementById("work")) return;
        e.preventDefault();
        const { href } = e.currentTarget;
        if (href !== location.href) history.pushState(null, "", href);
        if (plays && playable()) go(plays);
        else goTo(place);
        // The Tab key goes on from there, as after any link within a page.
        if (place !== "top")
          document.getElementById(place)!.focus({ preventScroll: true });
      }}
    />
  );
}
