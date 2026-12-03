'use client';

import React from 'react';
import { motion } from 'framer-motion';

export function FadeUp({
  children,
  delay = 0,
  className = '',
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.5, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function GoldDivider({ className = '' }: { className?: string }) {
  return (
    <div className={`flex items-center justify-center gap-3 ${className}`}>
      <span className="h-[1px] w-12 bg-gradient-to-r from-transparent to-gold-brand" />
      <span className="h-2 w-2 rotate-45 border border-gold-brand bg-gold-light/60" />
      <span className="h-[1px] w-12 bg-gradient-to-l from-transparent to-gold-brand" />
    </div>
  );
}
