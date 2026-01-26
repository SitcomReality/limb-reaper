// Topple / settling tuning constants
export const TOPPLE_PARAMS = {
    BASE_SETTLE_STRENGTH: 3,
    EASE_FACTOR_MULT: 0.6,
    UPRIGHT_IMPULSE_SCALE: 1.5,
    UPRIGHT_IMPULSE_MULT: 12,
    NEARLY_STILL_LIN_SQ: 1,
    NEARLY_STILL_ANG_SQ: 3,
    DAMPING_BASE: 0.4,
    DAMPING_NORMALIZED_MULT: 2.0
};

// Collision Dimensions
export const LIMB_DIMENSIONS = {
    RADIUS: 0.15,
    CAPSULE_CYLINDER_LEN: 0.6,
    GROUND_Y: 0.12
};

// Physics Constants
export const PHYSICS_PARAMS = {
    GRAVITY: 22,
    BOUNCE_THRESHOLD: 0.8,
    BOUNCE_MULT: -0.3,
    FRICTION_MULT: 3.5
};