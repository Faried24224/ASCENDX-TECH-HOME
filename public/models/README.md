# Custom 3D Models (.glb / .gltf)

Drop licensed manufacturer press-kit or Creative Commons `.glb` / `.gltf` 3D models into this folder to render them directly in the AscendX+ 3D Studio Viewer.

1. Place your file here, e.g. `public/models/iphone-16-pro-max.glb`.
2. In `src/data/mockups.ts` (or `src/data/extraGadgets.ts`), add `modelUrl` to the matching product:

```ts
modelUrl: '/models/iphone-16-pro-max.glb',
```

You can also preview any `.glb` or `.gltf` file immediately in the browser by opening a product's **3D Model** view and clicking **.GLB** in the bottom toolbar.

If a model file fails to load, the viewer automatically falls back to the built-in procedural 3D studio model.
