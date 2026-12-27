export function disposeScene(scene) {
  const dispose = new Set();
  scene?.traverse(obj => {
    if (obj.geometry) dispose.add(obj.geometry);
    for (const m of [].concat(obj.material || [])) {
      dispose.add(m);
      if (m.map) dispose.add(m.map);
    }
    if (obj.isInstancedMesh) dispose.add(obj);
  });
  for (const item of dispose) item.dispose();
}
