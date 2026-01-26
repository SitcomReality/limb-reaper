// Topple / settling tuning constants
export const TOPPLE_BASE_SETTLE_STRENGTH = 3;   // base per-frame lerp multiplier
export const TOPPLE_EASE_FACTOR_MULT = 0.6;       // additional strength scaled by easeFactor
export const TOPPLE_UPRIGHT_IMPULSE_SCALE = 1.5;  // scale applied to upright impulse
export const TOPPLE_UPRIGHT_IMPULSE_MULT = 12;    // further multiplier for impulse calculation
export const TOPPLE_NEARLY_STILL_LIN_SQ = 1;      // threshold for linear speed^2 considered nearly still
export const TOPPLE_NEARLY_STILL_ANG_SQ = 3;      // threshold for angular speed^2 considered nearly still
export const TOPPLE_DAMPING_BASE = 0.4;           // base damping per frame on rotation velocity
export const TOPPLE_DAMPING_NORMALIZED_MULT = 2.0;// extra damping scaled by normalized uprightness

// World Physics
export const GROUND_Y = 0.12;
export const GRAVITY = 22;
export const BOUNCE_THRESHOLD = 0.8;
export const BOUNCE_FACTOR = -0.3;
export const FRICTION_BASE = 3.5;

// Shadow Dimensions
export const LIMB_SHADOW_WIDTH = 0.3;
export const LIMB_SHADOW_HEIGHT = 0.9;
export const LIMB_SHADOW_DEPTH = 0.3;
export const LIMB_SHADOW_OFFSET_Y = -0.3;

export const HEAD_SHADOW_DIAMETER = 0.8;
export const BOSS_HEAD_SHADOW_DIAMETER = 1.2;