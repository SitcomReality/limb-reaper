/**
 * Declarative element creation helper.
 * @param {string} tag - HTML tag name
 * @param {Object} props - Attributes, events (on[Event]), style object, or dataset
 * @param {Array} children - Array of elements or strings
 */
export function el(tag, props = {}, children = []) {
    const element = document.createElement(tag);
    for (const [key, value] of Object.entries(props)) {
        if (key === 'style' && typeof value === 'object') {
            Object.assign(element.style, value);
        } else if (key.startsWith('on') && typeof value === 'function') {
            element.addEventListener(key.slice(2).toLowerCase(), value);
        } else if (key === 'className') {
            element.className = value;
        } else if (key === 'dataset' && typeof value === 'object') {
            Object.assign(element.dataset, value);
        } else if (key === 'innerHTML') {
            element.innerHTML = value;
        } else {
            element[key] = value;
        }
    }
    children.forEach(child => {
        if (!child) return;
        if (typeof child === 'string' || typeof child === 'number') {
            element.appendChild(document.createTextNode(String(child)));
        } else if (child instanceof HTMLElement || child instanceof SVGElement) {
            element.appendChild(child);
        }
    });
    return element;
}

export function createButton(text, onClick) {
    return el('button', { 
        className: 'ui-btn', 
        textContent: text, 
        onClick: onClick 
    });
}