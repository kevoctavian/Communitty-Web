const quick = { duration: 0.16, ease: [0.2, 0, 0, 1] }
const standard = { duration: 0.22, ease: [0.16, 1, 0.3, 1] }

export const fadeUp = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0, transition: standard },
  exit: { opacity: 0, y: 6, transition: quick },
}

export const scaleIn = {
  initial: { opacity: 0, scale: 0.98 },
  animate: { opacity: 1, scale: 1, transition: standard },
  exit: { opacity: 0, scale: 0.99, transition: quick },
}

export const sheet = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0, transition: standard },
  exit: { opacity: 0, y: 12, transition: quick },
}

export const stagger = {
  animate: { transition: { staggerChildren: 0.045, delayChildren: 0.025 } },
}

export const pressFeedback = {
  whileTap: { scale: 0.985 },
  transition: quick,
}

export const motionTransition = { quick, standard }
