export type RePlanTheme = 'light' | 'dark';

const key = 'replan.theme';

export function readTheme(): RePlanTheme {
  try {
    const saved = window.localStorage.getItem(key) ?? window.localStorage.getItem('replan.defense.theme');
    return saved === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export function applyTheme(theme: RePlanTheme) {
  document.documentElement.dataset.theme = theme;
}

export function saveTheme(theme: RePlanTheme) {
  applyTheme(theme);
  try {
    window.localStorage.setItem(key, theme);
  } catch {
    // The theme still applies for the current visit.
  }
}
