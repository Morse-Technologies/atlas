"use client";
import { useEffect } from "react";
import { installActiveGlow } from "ravennight/src/motion/activeGlow";
import { installPressFeedback } from "ravennight/src/motion/pressFeedback";
import { installStyleMorph } from "ravennight/src/motion/styleMorph";

// Not the library's installMotion(): its ambient drift restyles the whole page on every frame to move a canvas
// background Atlas leaves transparent.
const INSTALLERS = [installPressFeedback, installStyleMorph, installActiveGlow];

/**
 * Switches on Ravens Night micro-interactions. Render it inside a layout: it edits the DOM (glow lines), so
 * installing before that part of the tree has hydrated breaks hydration.
 */
export function Motion() {
  useEffect(() => {
    const uninstallers = INSTALLERS.map((install) => install());
    return () => uninstallers.forEach((uninstall) => uninstall());
  }, []);
  return null;
}
