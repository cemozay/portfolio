# cemozay.com

The portfolio of Yunus Cem Özay, full-stack developer. One main page (an early colour Macintosh whose screen shows who I am and my work, then the projects on an old phone, then About and contact) and a page for each project: Frames and Wappi.

In English, Turkish and French: `/en`, `/tr`, `/fr`.

## Built with

- Next.js 16 (App Router), React 19, TypeScript
- next-intl for the three languages
- Three.js for the computer and the phone, drawn on one canvas
- Motion (motion.dev) for the page's own movement
- Plain CSS modules
- Vitest and Playwright for tests

The page works without JavaScript and without 3D: photographs of the objects stand in for them, and everything can be read and used with a keyboard or a screen reader. With reduced motion switched on, nothing moves.

There is no contact form and no email address on the site; the way to reach me is [LinkedIn](https://www.linkedin.com/in/yunuscemozay).

## Running it

```bash
npm install
npm run dev        # http://localhost:3000
npm run build
npm test           # unit tests (after a build)
npm run e2e        # browser tests (after a build; uses the installed Chrome)
```

## License

MIT, see [LICENSE](LICENSE).
