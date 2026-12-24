// Small shared state between page controls and the WebGL stage.
export const stage = { parentheses: 1 };
export const setParentheses = (on) => { stage.parentheses = on ? 1 : 0; dispatchEvent(new Event('stage')); };
