import { AppShell } from '@/components/layout';

export default function Home() {
  return (
    <AppShell>
      <div className="flex items-center justify-center h-full bg-background">
        <div className="text-center space-y-4">
          <h1 className="text-4xl font-bold text-foreground">
            MatterMind Physics Simulation
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl">
            Welcome to MatterMind - an interactive 2D physics simulation
            platform. Use the toolbar to create objects and experiment with
            realistic physics.
          </p>
          <div className="mt-8 p-6 bg-card rounded-lg border border-border">
            <h2 className="text-xl font-semibold mb-4">Getting Started</h2>
            <ul className="text-left space-y-2 text-muted-foreground">
              <li>• Use the sidebar to manage objects and settings</li>
              <li>• Select tools from the toolbar to create physics objects</li>
              <li>• Click play to start the physics simulation</li>
              <li>• Experiment with different materials and properties</li>
            </ul>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
