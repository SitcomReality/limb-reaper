/**
 * CollisionUtils.js
 * Stateless utility functions for 2D XZ-plane collision detection.
 * Treats all entities as having infinite height (Doom-style).
 */

export const CollisionUtils = {
    /**
     * squared Euclidean distance between two points on XZ plane
     * @param {Object} p1 - {x, z}
     * @param {Object} p2 - {x, z}
     */
    getDistanceSq(p1, p2) {
        const dx = p1.x - p2.x;
        const dz = p1.z - p2.z;
        return dx * dx + dz * dz;
    },

    /**
     * Check intersection between two circles
     * @param {Object} c1 - {x, z, radius}
     * @param {Object} c2 - {x, z, radius}
     */
    checkCircleCircle(c1, c2) {
        const distSq = this.getDistanceSq(c1, c2);
        const rSum = c1.radius + c2.radius;
        return distSq < (rSum * rSum);
    },

    /**
     * Check intersection between Circle and Axis-Aligned Bounding Box (AABB)
     * @param {Object} circle - {x, z, radius}
     * @param {Object} box - {x, z, width, depth} (x,z is center)
     */
    checkCircleAABB(circle, box) {
        // Half extents
        const hw = box.width / 2;
        const hd = box.depth / 2;

        // Find closest point on box to circle center
        // Clamp circle center to box bounds
        const closestX = Math.max(box.x - hw, Math.min(circle.x, box.x + hw));
        const closestZ = Math.max(box.z - hd, Math.min(circle.z, box.z + hd));

        // Distance from closest point to circle center
        const dx = circle.x - closestX;
        const dz = circle.z - closestZ;

        return (dx * dx + dz * dz) < (circle.radius * circle.radius);
    },

    /**
     * Check intersection between Circle and Oriented Bounding Box (OBB)
     * Useful for player vs rotated limbs/capsules.
     * 
     * @param {Object} circle - {x, z, radius}
     * @param {Object} obb - {x, z, width, length, rotation} 
     *        (rotation is radians around Y axis)
     */
    checkCircleOBB(circle, obb) {
        // Transform circle center into OBB's local space
        const dx = circle.x - obb.x;
        const dz = circle.z - obb.z;

        // Rotate vector by -obb.rotation to align box with axes
        const cos = Math.cos(-obb.rotation);
        const sin = Math.sin(-obb.rotation);

        const localX = dx * cos - dz * sin;
        const localZ = dx * sin + dz * cos;

        // Now perform standard Circle vs AABB check at origin
        const hw = obb.width / 2;
        const hl = obb.length / 2;

        const closestX = Math.max(-hw, Math.min(localX, hw));
        const closestZ = Math.max(-hl, Math.min(localZ, hl));

        const distX = localX - closestX;
        const distZ = localZ - closestZ;

        return (distX * distX + distZ * distZ) < (circle.radius * circle.radius);
    },

    /**
     * Check if a point is inside an AABB
     * @param {Object} point - {x, z}
     * @param {Object} box - {x, z, width, depth}
     */
    checkPointInAABB(point, box) {
        const hw = box.width / 2;
        const hd = box.depth / 2;
        
        return point.x >= box.x - hw &&
               point.x <= box.x + hw &&
               point.z >= box.z - hd &&
               point.z <= box.z + hd;
    }
};