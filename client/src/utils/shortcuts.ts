type NavigatorWithUAData = Navigator & {
  userAgentData?: { platform?: string };
};

const nav =
  typeof navigator === 'undefined'
    ? undefined
    : (navigator as NavigatorWithUAData);

export const isApplePlatform = /mac|iphone|ipad|ipod/i.test(
  nav?.userAgentData?.platform || nav?.platform || nav?.userAgent || '',
);

export const searchShortcut = isApplePlatform
  ? { modifier: 'command', ariaKeys: 'Meta+K /' }
  : { modifier: 'Ctrl', ariaKeys: 'Control+K /' };

function isEditable(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  return (
    target.isContentEditable ||
    target.tagName === 'INPUT' ||
    target.tagName === 'TEXTAREA' ||
    target.tagName === 'SELECT'
  );
}

export function isSearchShortcut(e: KeyboardEvent) {
  if (e.altKey || e.shiftKey) return false;

  if (e.key.toLowerCase() === 'k') {
    return isApplePlatform ? e.metaKey && !e.ctrlKey : e.ctrlKey && !e.metaKey;
  }

  return e.key === '/' && !e.metaKey && !e.ctrlKey && !isEditable(e.target);
}
