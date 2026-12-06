import { store, triggerRender } from './store.js';

const stack = [{ screen: 'home', params: {} }];

export function currentRoute() {
  if (!store.session) return { screen: 'login', params: {} };
  return stack[stack.length - 1] || { screen: 'home', params: {} };
}

export function go(screen, params = {}) {
  store.sheet = null;
  store.speedDial = false;
  stack.push({ screen, params });
  triggerRender();
}

export function tab(screen) {
  store.sheet = null;
  store.speedDial = false;
  stack.length = 0;
  stack.push({ screen, params: {} });
  triggerRender();
}

export function back() {
  store.sheet = null;
  store.speedDial = false;
  if (stack.length > 1) stack.pop();
  else stack[0] = { screen: 'home', params: {} };
  triggerRender();
}

export function resetToHome() {
  stack.length = 0;
  stack.push({ screen: 'home', params: {} });
  triggerRender();
}
