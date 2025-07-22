'use client';

import { AppShell } from '@/components/layout';
import { PhysicsCanvas, PhysicsInitializer } from '@/components/physics';

export default function Home() {
  return (
    <AppShell>
      {/* Initialize physics engine */}
      <PhysicsInitializer />

      {/* Main physics canvas */}
      <PhysicsCanvas className="w-full h-full" />
    </AppShell>
  );
}
