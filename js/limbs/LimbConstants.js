export const PHYSICS_CONSTANTS = {
    GRAVITY: 22,
    GROUND_Y: 0.12,
    BOUNCE_DAMPING: -0.3,
    FRICTION: 3.5,
    TOPPLE: {
        BASE_STRENGTH: 3,
        EASE_FACTOR_MULT: 0.6,
        UPRIGHT_IMPULSE_SCALE: 1.5,
        UPRIGHT_IMPULSE_MULT: 12,
        NEARLY_STILL_LIN_SQ: 1,
        NEARLY_STILL_ANG_SQ: 3,
        DAMPING_BASE: 0.4,
        DAMPING_NORM_MULT: 2.0
    }
};

export const LIFETIME_CONSTANTS = {
    LIMB: 5.0,
    HEAD: 15.0,
    BOSS_HEAD: Infinity,
    EXPIRY_WARNING: 1.0
};