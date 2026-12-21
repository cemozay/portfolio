# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Personal portfolio site (cemozay.com): Next.js 15 App Router, React 19, TypeScript, Tailwind CSS 3, Framer Motion, next-intl 4.

## Commands

```bash
npm run dev        # dev server (Turbopack)
npm run build      # production build (Turbopack); also type-checks and lints
npm run start      # serve the production build
npm run lint       # ESLint; `npm run lint -- <path>` for one file
npx tsc --noEmit   # type-check only
```

There is no test framework. Lint currently reports a handful of warnings (`no-img-element`, unused `index`) and no errors.

The contact form sends email from the browser through EmailJS and needs these in `.env.local`: `NEXT_PUBLIC_EMAILJS_SERVICE_ID`, `NEXT_PUBLIC_EMAILJS_TEMPLATE_ID`, `NEXT_PUBLIC_EMAILJS_PUBLIC_KEY`. If unset they fall back to empty strings, so the form only fails on submit. The template params (`from_name`, `from_email`, `subject`, `message`, `to_email`) must match the template in the EmailJS dashboard.

## Routing and i18n

Locales are `en` (default), `tr` and `fr`; the README omits French. Every page lives under `src/app/[locale]/`, and `src/middleware.ts` redirects unprefixed paths to a locale.

- **The locale list is duplicated.** Adding a locale means updating `src/i18n.ts`, `src/middleware.ts` (both `locales` and the `matcher`), `src/app/sitemap.ts`, `LanguageToggle.tsx`, a new `locales/<code>.json`, and `common.language.languages` in every locale file. A new page must also be added to `pages` in `sitemap.ts`.
- **Links are prefixed by hand.** There is no next-intl navigation wrapper: use `next/link` with `` `/${locale}/...` `` and `useLocale()`.
- **Server-side translations need an explicit locale.** `src/i18n.ts` reads `locale`, not `requestLocale`, so calls such as `getTranslations("ns")` without a locale silently return English. Pass `{ locale }`, as `[locale]/layout.tsx` does with `getMessages`. All current translation use is in client components, through `NextIntlClientProvider`.
- The root `src/app/layout.tsx` renders `<html>` without `lang`, since it sits above `[locale]`; `LangSetter` sets it on the client. Site metadata is defined there in English only.
- `[locale]/[...slug]/page.tsx` exists only to call `notFound()`, so unknown paths render the localized `[locale]/not-found.tsx`.

## Content: `src/data` plus `locales`

Content is split between `src/data/*.ts` (structure, order, icons, images, links, technologies) and `locales/*.json` (displayed text). The data files also contain English text for many of the same fields, but the UI mostly ignores it, so editing a description in `src/data` has no visible effect. Change the text in all three locale files and keep their key sets identical.

- **Projects** are matched by id: each `id` in `projects.ts` needs `projects.items.<id>` in every locale file.
- **Education, experience, interests and languages** are matched by array index. `about/page.tsx` hardcodes the translation key for each position (e.g. index 0 is `fullstack`, anything else is `junior`). Adding or reordering entries in `personal.ts` requires updating those mappings too, or the wrong text is shown.
- **Skills** names are not translated; only the category labels are.
- `personalInfo` is used directly for name, location, email and LinkedIn, but `Footer.tsx` hardcodes its own copies of the social links.

## Theming

Dark mode is the `dark` class on `<html>`, set by `ThemeToggle` after mount from `localStorage.theme` or the system preference. `Logo` watches that class with a `MutationObserver` to swap images; there is no theme context.

The palette is defined twice, in `tailwind.config.ts` and as CSS variables in `globals.css`, and the two behave differently:

- Tailwind `retro-*` colors are fixed, so each needs an explicit dark variant: `bg-retro-bg dark:bg-retro-bg-dark`.
- CSS variables (`var(--primary)`, used by `Button`) switch automatically. In dark mode `--primary` and `--accent` swap values, so `var(--primary)` is not the same color as `retro-primary` there.

`globals.css` also defines the retro effect classes (`pixel-glow`, `scanlines`, `crt-flicker`, `pixel-border`). The `scroll-snap-*` classes used on pages and home sections are not defined anywhere; snapping comes from `html` in `globals.css` and the inline `scrollSnapAlign` in `FeaturedProjects`.
