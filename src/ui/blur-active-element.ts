interface BlurTarget {
  blur: () => void;
}

interface DocumentLike {
  activeElement: unknown;
}

function isBlurTarget(value: unknown): value is BlurTarget {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  if (!('blur' in value)) {
    return false;
  }
  return typeof (value as { blur?: unknown }).blur === 'function';
}

export function blurActiveElement(doc: DocumentLike): void {
  if (!isBlurTarget(doc.activeElement)) {
    return;
  }
  doc.activeElement.blur();
}
