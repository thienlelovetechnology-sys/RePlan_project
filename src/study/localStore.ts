import { useSyncExternalStore } from 'react';

const changeEvent = 'replan:storage';

export function createLocalStore<T>(name: string, initial: T) {
  const key = `replan.study.${name}`;
  let raw: string | null | undefined;
  let value = initial;
  function read(): T {
    try {
      const next = window.localStorage.getItem(key);
      if (raw !== next) {
        value = next === null ? initial : JSON.parse(next);
        raw = next;
      }
    } catch {
      value = initial;
      raw = undefined;
    }
    return value;
  }
  function subscribe(listener: () => void) {
    window.addEventListener(changeEvent, listener);
    window.addEventListener('storage', listener);
    return () => {
      window.removeEventListener(changeEvent, listener);
      window.removeEventListener('storage', listener);
    };
  }
  return {
    read,
    useValue: (): T => useSyncExternalStore(subscribe, read),
    update(transform: (previous: T) => T) {
      window.localStorage.setItem(key, JSON.stringify(transform(read())));
      window.dispatchEvent(new Event(changeEvent));
    },
  };
}

