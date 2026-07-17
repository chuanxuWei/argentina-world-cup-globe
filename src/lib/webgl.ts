export function supportsWebGL(): boolean {
  if (typeof window === 'undefined' || !window.WebGLRenderingContext) {
    return false
  }

  try {
    const canvas = document.createElement('canvas')
    return Boolean(
      canvas.getContext('webgl2') || canvas.getContext('webgl'),
    )
  } catch {
    return false
  }
}
