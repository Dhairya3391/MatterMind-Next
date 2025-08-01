# Project Structure & Organization

## Directory Structure

```
mattermind-nextjs/
├── src/
│   ├── app/                     # Next.js App Router
│   │   ├── globals.css         # Global styles
│   │   ├── layout.tsx          # Root layout
│   │   ├── page.tsx            # Home page
│   │   └── loading.tsx         # Loading UI
│   ├── components/             # React components
│   │   ├── ui/                 # shadcn/ui components
│   │   ├── physics/            # Physics-related components
│   │   ├── layout/             # Layout components
│   │   └── common/             # Shared components
│   ├── lib/                    # Utilities and configurations
│   │   ├── physics/            # Physics engine
│   │   ├── stores/             # State management
│   │   ├── utils/              # Utility functions
│   │   ├── types/              # TypeScript definitions
│   │   └── constants/          # App constants
│   └── hooks/                  # Custom React hooks
├── public/                     # Static assets
├── .kiro/                      # Kiro configuration
└── docs/                       # Documentation
```

## Component Organization

### Physics Components (`src/components/physics/`)

- `PhysicsCanvas.tsx` - Main canvas component
- `ObjectForm.tsx` - Object creation form
- `ObjectsList.tsx` - Object management list
- `SimulationControls.tsx` - Physics controls

### Layout Components (`src/components/layout/`)

- `AppShell.tsx` - Main application shell
- `Header.tsx` - Application header
- `Sidebar.tsx` - Collapsible sidebar
- `ToolBar.tsx` - Floating toolbar

### UI Components (`src/components/ui/`)

- shadcn/ui components (Button, Input, Dialog, etc.)
- Follow shadcn/ui naming conventions
- Use Radix UI primitives as base

## State Management (`src/lib/stores/`)

- `physics-store.ts` - Physics engine state
- `ui-store.ts` - UI state (sidebar, theme, active tool)
- `settings-store.ts` - User preferences

## Utility Organization (`src/lib/`)

- `utils/` - General utility functions
- `physics/` - Physics engine wrapper and utilities
- `types/` - TypeScript type definitions
- `constants/` - Application constants

## File Naming Conventions

- Components: PascalCase (e.g., `PhysicsCanvas.tsx`)
- Hooks: camelCase with `use` prefix (e.g., `usePhysics.ts`)
- Utilities: camelCase (e.g., `animations.ts`)
- Types: camelCase with descriptive names (e.g., `physics.ts`)
- Constants: camelCase (e.g., `materials.ts`)

## Import Organization

1. React and Next.js imports
2. Third-party library imports
3. Internal component imports
4. Utility and type imports
5. Relative imports

## Path Aliases

- Use `@/` for `src/` directory
- Example: `import { Button } from "@/components/ui/button"`
