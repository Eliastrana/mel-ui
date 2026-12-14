# mel-UI

The design system of the Meløya app and [meloya.no](https://www.meloya.no): sea green, warm stone, and Redaction for headings. React components with Tailwind, documented in Storybook. This is version 2, a full redo of the first mel-UI.

## Run it

```bash
npm install
npm run dev        # Storybook on http://localhost:6006
npm run build      # static site in storybook-static/
npm run typecheck
```

## What is in it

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

## Use it in a Next.js site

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
