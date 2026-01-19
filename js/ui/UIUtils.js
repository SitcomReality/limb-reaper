export function createButton(text, onClick) {
    const btn = document.createElement('button');
    btn.textContent = text;
    btn.style.cssText = `
        background: transparent;
        color: white;
        border: 2px solid white;
        padding: 15px 0;
        font-size: 1.2em;
        font-weight: bold;
        cursor: pointer;
        transition: all 0.2s;
        font-family: inherit;
    `;
    
    btn.onmouseenter = () => {
        btn.style.background = 'white';
        btn.style.color = 'black';
    };
    btn.onmouseleave = () => {
        btn.style.background = 'transparent';
        btn.style.color = 'white';
    };
    
    btn.onclick = (e) => {
        onClick(e);
    };
    
    return btn;
}