// Physics tuning constants for limbs (easy to tweak)
export const TOPPLE_BASE_SETTLE_STRENGTH = 3;   // base per-frame lerp multiplier
export const TOPPLE_EASE_FACTOR_MULT = 0.6;       // additional strength scaled by easeFactor
export const TOPPLE_UPRIGHT_IMPULSE_SCALE = 1.5;  // scale applied to upright impulse
export const TOPPLE_UPRIGHT_IMPULSE_MULT = 12;    // further multiplier for impulse calculation
export const TOPPLE_NEARLY_STILL_LIN_SQ = 1;      // threshold for linear speed^2 considered nearly still
export const TOPPLE_NEARLY_STILL_ANG_SQ = 3;      // threshold for angular speed^2 considered nearly still
export const TOPPLE_DAMPING_BASE = 0.4;           // base damping per frame on rotation velocity
export const TOPPLE_DAMPING_NORMALIZED_MULT = 2.0;// extra damping scaled by normalized uprightness