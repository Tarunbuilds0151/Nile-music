import type { Transition } from "framer-motion";

export const OBSIDIAN_SPRING: Transition = {
  type: "spring",
  stiffness: 340,
  damping: 30,
  mass: 0.85,
};

export const SOFT_SPRING: Transition = {
  type: "spring",
  stiffness: 220,
  damping: 26,
  mass: 1,
};

export const SNAPPY_SPRING: Transition = {
  type: "spring",
  stiffness: 460,
  damping: 32,
};
