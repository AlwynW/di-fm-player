export function getStorageItem(key: string, fallback: string | null): string | null {
  const v = localStorage.getItem(key);
  return v === null ? fallback : v;
}

export function setStorageItem(key: string, value: string): void {
  localStorage.setItem(key, value);
}

export function removeStorageItem(key: string): void {
  localStorage.removeItem(key);
}
