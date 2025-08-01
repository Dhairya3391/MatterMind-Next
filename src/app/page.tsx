'use client';

import { AppShell } from '@/components/layout';
import { PhysicsCanvas } from '@/components/physics';

export default function Home() {
  return (
    <AppShell>
      {/* Main physics canvas with integrated initialization */}
      <PhysicsCanvas className="w-full h-full" />
    </AppShell>
  );
}
