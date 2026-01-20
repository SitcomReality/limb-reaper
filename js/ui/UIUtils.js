export function createButton(text, onClick) {
    const btn = document.createElement('button');
    btn.textContent = text;
    btn.className = 'ui-btn';
    btn.onclick = (e) => {
        onClick(e);
    };
    return btn;
}