'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { BlueprintGrid } from '@/components/site/backgrounds';

export function AuroraBackground() {
  return (
    <div className="absolute inset-0 overflow-hidden bg-[#0A1128]">
      {/* Aurora Gradients */}
      <motion.div
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 0.6, scale: 1 }}
        transition={{ duration: 4, repeat: Infinity, repeatType: 'reverse', ease: 'easeInOut' }}
        className="absolute -top-[20%] -right-[10%] h-[80%] w-[70%] rounded-full bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-blue-600/40 via-cyan-500/20 to-transparent blur-3xl pointer-events-none mix-blend-screen"
      />
      
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 0.4, scale: 1.1 }}
        transition={{ duration: 5, delay: 1, repeat: Infinity, repeatType: 'reverse', ease: 'easeInOut' }}
        className="absolute top-[10%] left-[20%] h-[60%] w-[50%] rounded-full bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-indigo-500/30 via-blue-500/10 to-transparent blur-3xl pointer-events-none mix-blend-screen"
      />

      <motion.div
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 0.5, x: 20 }}
        transition={{ duration: 6, delay: 2, repeat: Infinity, repeatType: 'reverse', ease: 'easeInOut' }}
        className="absolute -bottom-[20%] right-[20%] h-[60%] w-[60%] rounded-full bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-blue-700/30 via-cyan-600/10 to-transparent blur-3xl pointer-events-none mix-blend-screen"
      />

      {/* Blueprint Architecture Overlay */}
      <div className="absolute inset-0 opacity-[0.15] mix-blend-overlay">
        <BlueprintGrid />
      </div>

      {/* Floating Particles */}
      {[...Array(12)].map((_, i) => (
        <motion.div
          key={`particle-${i}`}
          initial={{ 
            opacity: 0, 
            y: Math.random() * 400 + 100, 
            x: Math.random() * 800 
          }}
          animate={{ 
            opacity: [0, 0.4, 0], 
            y: Math.random() * 200 - 100 
          }}
          transition={{ 
            duration: Math.random() * 4 + 4, 
            repeat: Infinity, 
            delay: Math.random() * 5 
          }}
          className="absolute h-1 w-1 rounded-full bg-cyan-300 blur-[1px]"
          style={{
            left: `${Math.random() * 100}%`,
            top: `${Math.random() * 100}%`,
          }}
        />
      ))}
      
      {/* Animated Line Art Building */}
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.5 }}
        transition={{ duration: 2 }}
        className="absolute bottom-0 left-0 right-0 h-[60%] pointer-events-none overflow-hidden flex items-end justify-center"
      >
        <svg viewBox="0 0 800 400" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full text-blue-300 preserve-3d origin-bottom">
          <g stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round">
            
            {/* Draw Base Building Outline */}
            <motion.path 
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 3, ease: "easeInOut" }}
              d="M150 400 L150 200 L350 150 L500 150 L650 200 L650 400" 
            />
            <motion.path 
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 3, delay: 0.5, ease: "easeInOut" }}
              d="M200 400 L200 220 L350 170 L500 170 L600 220 L600 400" 
            />
            
            {/* Draw Columns and Grid lines */}
            {[...Array(20)].map((_, i) => (
               <motion.line 
                 key={i} 
                 initial={{ pathLength: 0, opacity: 0 }}
                 animate={{ pathLength: 1, opacity: 0.3 }}
                 transition={{ duration: 1.5, delay: 1 + i * 0.05, ease: "easeOut" }}
                 x1={150 + i*26.3} y1="200" 
                 x2={150 + i*26.3} y2="400" 
               />
            ))}
            
            {/* Draw Horizontal floors */}
            {[...Array(10)].map((_, i) => (
               <motion.line 
                 key={`h-${i}`} 
                 initial={{ pathLength: 0, opacity: 0 }}
                 animate={{ pathLength: 1, opacity: 0.3 }}
                 transition={{ duration: 2, delay: 1.5 + i * 0.1, ease: "easeOut" }}
                 x1="150" y1={400 - i*20} 
                 x2="650" y2={400 - i*20} 
               />
            ))}
            
            {/* Architectural details / Entrance */}
            <motion.rect 
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 2, delay: 2.5 }}
              x="350" y="150" width="150" height="20" 
            />
            <motion.path 
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 2, delay: 2.8 }}
              d="M370 150 L425 90 L480 150 Z" 
            />
            <motion.rect 
              initial={{ pathLength: 0, fill: "transparent" }}
              animate={{ pathLength: 1, fill: "currentColor" }}
              transition={{ duration: 1.5, delay: 3 }}
              fillOpacity="0.1"
              x="380" y="300" width="90" height="100" 
            />
            
            {/* Abstract radial waves emanating from building */}
            <motion.circle 
              initial={{ r: 0, opacity: 0 }}
              animate={{ r: 300, opacity: [0, 0.2, 0] }}
              transition={{ duration: 4, repeat: Infinity, delay: 3 }}
              cx="425" cy="350" fill="none" strokeWidth="1"
            />
            <motion.circle 
              initial={{ r: 0, opacity: 0 }}
              animate={{ r: 300, opacity: [0, 0.1, 0] }}
              transition={{ duration: 4, repeat: Infinity, delay: 4.5 }}
              cx="425" cy="350" fill="none" strokeWidth="1"
            />
          </g>
        </svg>
      </motion.div>

      {/* Subtle Noise Texture Overlay */}
      <div className="absolute inset-0 bg-[url('/noise.png')] opacity-[0.03] mix-blend-overlay pointer-events-none" />
      
      {/* Vignette to focus center */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_0%,rgba(10,17,40,0.8)_100%)] pointer-events-none" />
    </div>
  );
}
