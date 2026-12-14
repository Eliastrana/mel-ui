# mel-UI

Every component in the Meløya app and on [meloya.no](https://www.meloya.no), running in one Storybook so you can see how they look and behave, plus the small shared design system they are moving towards: sea green, warm stone, and Redaction for headings. This is version 2, a full redo of the first mel-UI.

## Run it

```bash
npm install --legacy-peer-deps
npm run dev        # Storybook on http://localhost:6006
npm run build      # static site in storybook-static/
npm run typecheck  # the design system in src/
```

Use the toolbar to switch between light and dark (website and design system) and between signed in and signed out.

## What is in it

| Sidebar | What it shows |
| --- | --- |
| Design system | the shared tokens and components in `src/` |
| App | the React Native components of the Meløya app, drawn in the browser at phone width |
| Website | the React components of meloya.no |

The App and Website examples use the **real component code**, copied into `sources/` by `scripts/sync.mjs`. After changing either project, copy again:

```bash
npm run sync -- ../meloyapp ../meloyadotno/meloyadotno
```

## What is real and what is not

The components and their styling are the real ones. Everything around them is a stand-in from `mocks/`:

- **Data** comes from made-up Sanity documents, an in-memory database and canned replies. Nothing is sent to any live service, and nothing you press is saved.
- **People, photos and maps** are invented or drawn.
- **Phone features** such as native menus, Live Activities, the camera and haptics do nothing. The app is rendered with React Native for Web, so it can differ from iOS and Android.
- **3D figures** need model files that are not included.

Some components only appear in certain conditions. The floating chat button shows on wide screens only, and dialogs open from a button in the example.

## Coverage

Of 219 component files, 211 have their own example and 4 are shown as part of others (both `AuthProvider`s, `HousePin` and `MeloymojiPin`). These 4 have none:

| File | Why |
| --- | --- |
| `app/components/ferga/FerryLiveActivityCoordinator.tsx` | draws nothing, it keeps the iOS Live Activity up to date |
| `app/components/ferga/OsMap.web.tsx` | the web variant of `OsMap`, which has an example |
| `app/components/ui/icon-symbol.ios.tsx` | the iOS variant of `IconSymbol`, which has an example |
| `web/components/layout/AppShell.tsx` | the outer shell of the whole site, its parts are under "Page frame" |

Screens (`app/` in the app) and pages (`app/` in the website) are not components and are not included.

## The design system

| Group | Components |
| --- | --- |
| Foundations | colours (light, dark, app palettes), typography, corners, shadows, spacing, icons |
| Actions | `Button`, `IconButton`, `Chip`, `Segmented` |
| Forms | `TextField`, `TextArea`, `Select`, `SearchInput`, `Switch`, `SwitchRow` |
| Layout | `Card`, `Group`, `Row`, `PageHeader`, `SectionHeader` |
| Display | `Badge`, `Tag`, `Avatar`, `UserPill`, `Stat`, `DataTable` |
| Feedback | `Spinner`, `Skeleton`, `SkeletonList`, `ErrorNote`, `EmptyState`, `Modal`, `ConfirmDialog` |
| Navigation | `NavPill`, `TabNav`, `ThemeToggle` |
| Meløya | `NewsCard`, `EventRow`, `QueueBadge`, `Departure`, `TicketCard`, `QuizBanner`, `QuizAnswer` |

### Use it in a Next.js site

The package ships TypeScript source.

1. Install it from GitHub, together with `framer-motion`, `material-symbols` and Tailwind 3.
2. In `next.config`, add `transpilePackages: ["melui"]`.
3. In `tailwind.config`, add the preset and let Tailwind read the components:

   ```js
   import melui from "melui/preset";
   export default { presets: [melui], content: [/* your files */, "./node_modules/melui/src/**/*.{ts,tsx}"] };
   ```

4. Import `melui/styles.css` once. It includes the `@tailwind` directives, so it replaces yours.
5. Wrap the app in `<LinkProvider link={Link}>` with `next/link`, so links navigate client side.

Dark mode is the `dark` class on `<html>`.

The React Native app has its own components; it shares the colours, not this code.

## Fonts

Redaction by MCKL (Jeremy Mickel and Forest Young) is licensed under the [SIL Open Font License 1.1](https://openfontlicense.org). Icons are Google's Material Symbols.
