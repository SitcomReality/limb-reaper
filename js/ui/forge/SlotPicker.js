import {
    FAMILIES, familyCounts, dominantFamily,
    isCapstoneEligible, effectCount, MAX_EFFECTS_PER_SLOT
} from '../../build/EffectFamilies.js';
import { capstoneForFamily } from '../../build/Capstones.js';

/**
 * Modal that asks which weapon slot receives an effect or capstone.
 * Eligibility is computed here so the player cannot waste a purchase.
 */
export function openSlotPicker(upgrade, player, { onSelect = null, onDeny = null } = {}) {
    const overlay = document.createElement('div');
    overlay.className = 'slot-selection-overlay';

    const panel = document.createElement('div');
    panel.className = 'slot-selection-panel';

    const title = document.createElement('h2');
    title.className = 'slot-selection-title';
    title.textContent = upgrade.type === 'capstone' ? 'WHERE DOES IT BLOOM?' : 'CHOOSE A SLOT';
    panel.appendChild(title);

    const sub = document.createElement('div');
    sub.className = 'slot-selection-sub';
    sub.textContent = upgrade.name;
    panel.appendChild(sub);

    const list = document.createElement('div');
    list.className = 'slot-btn-container';

    (player?.weapons || []).forEach((weapon, index) => {
        const counts = familyCounts(weapon);
        const dominant = dominantFamily(weapon);
        const appliedCount = effectCount(weapon);

        let eligible = true;
        let stateText = `${appliedCount}/${MAX_EFFECTS_PER_SLOT} EFFECTS`;

        if (upgrade.type === 'capstone') {
            eligible = isCapstoneEligible(weapon) && dominant?.family === upgrade.family;
            stateText = eligible
                ? `READY — ${FAMILIES[upgrade.family].name} ${dominant.count}/3`
                : `${FAMILIES[upgrade.family].name} ${counts[upgrade.family]}/3`;
        } else {
            const already = !!(weapon.appliedEffects && weapon.appliedEffects[upgrade.id]);
            eligible = already || appliedCount < MAX_EFFECTS_PER_SLOT;
            if (weapon.capstone) stateText += ` • ${capstoneForFamily(weapon.capstone).name}`;
        }

        const btn = document.createElement('button');
        btn.className = 'ui-btn slot-btn';
        btn.disabled = !eligible;
        btn.style.opacity = eligible ? '1' : '0.4';
        btn.innerHTML = `<span class="slot-label">SLOT ${index + 1}</span><span class="slot-weapon">${weapon.name}</span><span class="slot-state">${stateText}</span>`;
        if (eligible) {
            btn.onclick = () => {
                if (overlay.parentNode) document.body.removeChild(overlay);
                const result = onSelect?.(upgrade.id, index);
                if (!result) onDeny?.();
            };
        }
        list.appendChild(btn);
    });

    panel.appendChild(list);

    const cancelBtn = document.createElement('button');
    cancelBtn.className = 'ui-btn slot-cancel-btn';
    cancelBtn.textContent = 'CANCEL';
    cancelBtn.onclick = () => {
        if (overlay.parentNode) document.body.removeChild(overlay);
    };
    panel.appendChild(cancelBtn);

    overlay.appendChild(panel);
    overlay.onclick = (event) => {
        if (event.target === overlay && overlay.parentNode) document.body.removeChild(overlay);
    };
    document.body.appendChild(overlay);
}
