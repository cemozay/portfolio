import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";

export default createMiddleware(routing);

export const config = {
  // Every page address, but not Next.js internals or files such as /icon1.png.
  matcher: "/((?!_next|_vercel|.*\\..*).*)",
};
