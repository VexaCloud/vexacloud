export function disposeLevel(level) {
  if (!level) return;
  for (const t of level.textures) t.dispose();
  level.group.traverse((o) => {
    if (o.isMesh || o.isPoints || o.isLine) o.geometry.dispose();
  });
}
