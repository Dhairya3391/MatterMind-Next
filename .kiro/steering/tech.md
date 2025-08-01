# Technology Stack & Build System

## Core Framework

- **Next.js 14+** with App Router
- **React 18+** with TypeScript
- **Tailwind CSS** for styling
- **Framer Motion** for animations

## Key Dependencies

- **Matter.js** - 2D physics engine
- **Zustand** - State management
- **shadcn/ui** - UI component library
- **Radix UI** - Accessible primitives
- **Lucide React** - Icon library
- **next-themes** - Dark/light mode support

## Development Tools

- **ESLint** with Next.js configuration
- **TypeScript** in strict mode
- **Tailwind CSS** with custom configuration
- **pnpm** as package manager

## Common Commands

### Development

```bash
pnpm dev          # Start development server (http://localhost:3000)
pnpm build        # Build for production
pnpm start        # Start production server
pnpm lint         # Run ESLint
```

### Package Management

```bash
pnpm install      # Install dependencies
pnpm add <pkg>    # Add new dependency
pnpm add -D <pkg> # Add dev dependency
```

## Code Style Guidelines

- Use TypeScript for all new files
- Follow Next.js App Router conventions
- Use Tailwind CSS classes over custom CSS
- Implement proper error boundaries
- Use the `cn()` utility for conditional classes
- Follow React hooks best practices
- Implement proper accessibility attributes

## Performance Considerations

- Use Next.js Image component for images
- Implement proper code splitting
- Optimize canvas rendering for physics simulation
- Use React.memo and useMemo for expensive operations
- Implement proper cleanup for physics engine
