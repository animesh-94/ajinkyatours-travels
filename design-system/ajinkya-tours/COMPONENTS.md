# Component Inventory (`COMPONENTS.md`)

*(Note: 21st.dev Magic MCP is not connected in this workspace; all UI primitives follow tuned shadcn/ui patterns or custom accessible SVG implementations audited for zero network calls, zero hard-coded colors, and strict token compliance.)*

| Component | File | Source / Origin | Notes & Dependencies |
|---|---|---|---|
| `Button` | `src/components/ui/button.tsx` | Tuned shadcn/ui CVA pattern | 6px radius, 44px min tap target, `#1C1917` on `#FF9933` primary; `class-variance-authority` |
| `Badge` | `src/components/ui/badge.tsx` | Tuned shadcn/ui CVA pattern | 6px radius, semantic status tokens (`success`, `warning`, `danger`, `info`, `ladies`) |
| `Input` | `src/components/ui/input.tsx` | Tuned shadcn/ui input | 6px radius, 44px min height, `text-base` 16px, `--ring` focus |
| `Skeleton` | `src/components/ui/skeleton.tsx` | Tuned shadcn/ui skeleton | Matches exact `TripCard` / seat map layout dimensions to prevent CLS |
| `EmptyState` / `ErrorState` | `src/components/ui/empty-state.tsx`, `src/components/ui/error-state.tsx` | Custom semantic wrappers | Actionable operator copy + retry/reset controls |
| `YatraRouteSpine` | `src/components/shared/yatra-route-spine.tsx` | Custom (inline SVG + CSS) | Signature vertical route timeline with Ashtavinayak stops, tabular times/offsets |
| `SearchBar` | `src/components/shared/search-bar.tsx` | Custom combobox + date + selects | Solid `--surface` panel (no glass), keyboard `ArrowUp/Down/Enter/Escape` city combobox, 6px controls |
| `TripCard` | `src/components/shared/trip-card.tsx` | Custom timetable row | Departure -> arrival (`tabular-nums`), Fraunces route (`>= 20px`), plain `"N seats left"`, inline `"Fare breakup"` toggle |
| `PrivateCarTable` | `src/components/shared/private-car-table.tsx` | Custom responsive comparison table | Vehicle, AC Type, Person, Room, GST-inclusive Cost (`tabular-nums`), `"Book car"` CTA |
| `SeatMap` + `SeatTile` | `src/components/shared/seat-map.tsx`, `src/components/shared/seat-tile.tsx` | Custom SVG + accessible controls | SVG deck layout + SVG pattern states (check icon, hatched booked, dashed+clock held, ladies emblem); Motion spring `500/30` |
| `Drawer` | `src/components/shared/drawer.tsx` | Custom Motion sheet/drawer | 250ms ease-out, bottom sheet on mobile / right drawer on desktop, Escape & backdrop close, `--shadow-popover` |
| `DataTable` | `src/components/shared/data-table.tsx` | Custom typed table | Search, filter tabs, sortable headers, 1px borders, empty/loading states |
| `FaqAccordion` | `src/components/booking/faq-accordion.tsx` | Custom accessible disclosure | Native `<button aria-expanded>` + Motion height/opacity respecting reduced motion |

