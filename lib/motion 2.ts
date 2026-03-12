// Motion animation presets for consistent animations throughout the app
// Uses motion/react instead of framer-motion for better performance

export const pageVariants = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -20 },
};

export const fadeIn = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit: { opacity: 0 },
};

export const slideIn = {
  initial: { x: -20, opacity: 0 },
  animate: { x: 0, opacity: 1 },
  exit: { x: 20, opacity: 0 },
};

export const scaleIn = {
  initial: { scale: 0.9, opacity: 0 },
  animate: { scale: 1, opacity: 1 },
  exit: { scale: 0.9, opacity: 0 },
};

export const cardVariants = {
  initial: { opacity: 0, y: 20, scale: 0.95 },
  animate: { opacity: 1, y: 0, scale: 1 },
  hover: { scale: 1.02 },
};

export const cardGridVariants = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
};

export const listItemVariants = {
  initial: { opacity: 0, x: -20 },
  animate: { opacity: 1, x: 0 },
};

// Transition presets
export const springTransition = {
  type: "spring",
  damping: 25,
  stiffness: 300,
};

export const easeTransition = {
  duration: 0.3,
  ease: "easeInOut",
};