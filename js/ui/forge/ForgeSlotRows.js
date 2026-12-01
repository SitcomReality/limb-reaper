import { WEAPON_EFFECTS } from '../../upgrades/UpgradeData.js';
import {
    FAMILIES, familyOf, familyCounts, dominantFamily,
    isCapstoneEligible, appliedEffectIds, effectCount, MAX_EFFECTS_PER_SLOT
} from '../../build/EffectFamilies.js';
import { capstoneForFamily } from '../../build/Capstones.js';

/**
 * The "YOUR ARMS" section of the forge: what each slot holds, how close it is
 * to a capstone, and the free reforge / paid graft controls.
 */
export function renderForgeSlots(container, player, { dust = 0, onGraft = null, onReforge = null } = {}) {
    container.innerHTML = '';
    if (!player || !Array.isArray(player.weapons)) return;

    const heading = document.createElement('div');
    heading.className = 'forge-slots-title';
    heading.textContent = 'YOUR ARMS';
    container.appendChild(heading);

    player.weapons.forEach((weapon, index) => {
        const counts = familyCounts(weapon);
        const capstone = weapon.capstone ? capstoneForFamily(weapon.capstone) : null;
        const effectIds = appliedEffectIds(weapon);

        const row = document.createElement('div');
        row.className = 'forge-slot';

        const head = document.createElement('div');
        head.className = 'forge-slot-head';
        const name = document.createElement('span');
        name.className = 'forge-slot-name';
        name.textContent = `SLOT ${index + 1} — ${weapon.name}`;
        head.appendChild(name);

        if (capstone) {
            const cap = document.createElement('span');
            cap.className = 'forge-capstone-chip';
            cap.textContent = capstone.name;
            head.appendChild(cap);
        } else if (isCapstoneEligible(weapon)) {
            const dominant = dominantFamily(weapon);
            const ready = document.createElement('span');
            ready.className = 'forge-capstone-ready';
            ready.textContent = `CAPSTONE READY — ${FAMILIES[dominant.family].name} ${dominant.count}/3`;
            head.appendChild(ready);
        }
        row.appendChild(head);

        const chips = document.createElement('div');
        chips.className = 'forge-slot-chips';
        if (!effectIds.length) {
            const none = document.createElement('span');
            none.className = 'forge-chip-empty';
            none.textContent = 'No effects';
            chips.appendChild(none);
        } else {
            effectIds.forEach(id => {
                const meta = FAMILIES[familyOf(id)];
                const chip = document.createElement('span');
                chip.className = 'forge-chip';
                if (meta) {
                    chip.style.borderColor = meta.color;
                    chip.style.color = meta.color;
                }
                chip.textContent = WEAPON_EFFECTS[id]?.name || id;
                chips.appendChild(chip);
            });
        }
        row.appendChild(chips);

        const reads = document.createElement('div');
        reads.className = 'forge-slot-reads';
        Object.entries(counts).forEach(([family, count]) => {
            if (!count) return;
            const meta = FAMILIES[family];
            const read = document.createElement('span');
            read.className = 'family-read';
            read.style.color = meta.color;
            read.textContent = `${meta.name} ${count}/3`;
            reads.appendChild(read);
        });
        row.appendChild(reads);

        const actions = document.createElement('div');
        actions.className = 'forge-slot-actions';

        const graft = document.createElement('button');
        graft.className = 'ui-btn forge-slot-btn';
        graft.textContent = 'GRAFT (1 DUST)';
        graft.disabled = dust < 1 || effectCount(weapon) >= MAX_EFFECTS_PER_SLOT;
        graft.style.opacity = graft.disabled ? '0.4' : '1';
        graft.onclick = () => onGraft?.(index);
        actions.appendChild(graft);

        const reforge = document.createElement('button');
        reforge.className = 'ui-btn forge-slot-btn forge-reforge';
        reforge.textContent = 'REFORGE (FREE)';
        reforge.disabled = effectCount(weapon) === 0 && !weapon.capstone;
        reforge.style.opacity = reforge.disabled ? '0.4' : '1';
        reforge.onclick = () => onReforge?.(index);
        actions.appendChild(reforge);

        row.appendChild(actions);
        container.appendChild(row);
    });
}
