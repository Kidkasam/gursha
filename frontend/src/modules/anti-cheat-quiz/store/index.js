// Feature-scoped state store for anti-cheat-quiz
export const initialQuizState = {
  activeSessionId: null,
  currentStep: 'idle', // idle | watching | quiz | survey | rewarded
  watchedSeconds: 0,
  blurViolations: 0,
};
