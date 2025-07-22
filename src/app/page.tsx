'use client';

import { motion } from 'framer-motion';
import { AppShell } from '@/components/layout';
import {
  StaggerContainer,
  StaggerItem,
} from '@/components/common/MotionWrapper';
import { durations, easings } from '@/lib/utils/animations';

export default function Home() {
  return (
    <AppShell>
      <div className="flex items-center justify-center h-full bg-background">
        <StaggerContainer className="text-center space-y-6 max-w-4xl mx-auto px-6">
          <StaggerItem>
            <motion.h1
              className="text-4xl md:text-5xl font-bold text-foreground"
              whileHover={{
                scale: 1.02,
                transition: { duration: durations.fast },
              }}
            >
              MatterMind Physics Simulation
            </motion.h1>
          </StaggerItem>

          <StaggerItem>
            <motion.p
              className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: durations.normal,
                delay: 0.2,
                ease: easings.easeOut,
              }}
            >
              Welcome to MatterMind - an interactive 2D physics simulation
              platform. Use the toolbar to create objects and experiment with
              realistic physics.
            </motion.p>
          </StaggerItem>

          <StaggerItem>
            <motion.div
              className="mt-8 p-6 bg-card/50 backdrop-blur-sm rounded-xl border border-border shadow-lg"
              whileHover={{
                scale: 1.02,
                boxShadow: '0 8px 32px rgba(0, 0, 0, 0.12)',
                transition: { duration: durations.normal },
              }}
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: durations.normal,
                delay: 0.4,
                ease: easings.easeOut,
              }}
            >
              <motion.h2
                className="text-xl font-semibold mb-4 text-foreground"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.6, duration: durations.normal }}
              >
                Getting Started
              </motion.h2>
              <motion.ul
                className="text-left space-y-3 text-muted-foreground"
                initial="hidden"
                animate="visible"
                variants={{
                  hidden: { opacity: 0 },
                  visible: {
                    opacity: 1,
                    transition: {
                      staggerChildren: 0.1,
                      delayChildren: 0.7,
                    },
                  },
                }}
              >
                {[
                  'Use the sidebar to manage objects and settings',
                  'Select tools from the toolbar to create physics objects',
                  'Click play to start the physics simulation',
                  'Experiment with different materials and properties',
                ].map((item, index) => (
                  <motion.li
                    key={index}
                    className="flex items-center space-x-2"
                    variants={{
                      hidden: { opacity: 0, x: -20 },
                      visible: {
                        opacity: 1,
                        x: 0,
                        transition: {
                          duration: durations.normal,
                          ease: easings.easeOut,
                        },
                      },
                    }}
                    whileHover={{
                      x: 4,
                      transition: { duration: durations.fast },
                    }}
                  >
                    <motion.span
                      className="w-2 h-2 bg-primary rounded-full flex-shrink-0"
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{
                        delay: 0.8 + index * 0.1,
                        duration: durations.fast,
                        type: 'spring',
                        stiffness: 300,
                      }}
                    />
                    <span>{item}</span>
                  </motion.li>
                ))}
              </motion.ul>
            </motion.div>
          </StaggerItem>
        </StaggerContainer>
      </div>
    </AppShell>
  );
}
