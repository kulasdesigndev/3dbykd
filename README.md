# 3D by KD

React storefront and studio admin for the 3D by KD product collection. STL and 3MF models can be imported from the admin, displayed in collection cards, and orbited interactively with Three.js.

## Run locally

Requires Node.js 18+ and npm.

```sh
npm install
npm run dev
```

Open the local URL printed by Vite. Create a production build with `npm run build`, or preview it using `npm run preview`.

Product and category changes are stored in the browser's local storage; imported 3D model files use IndexedDB because models are too large for local storage. Both are scoped to this site and browser. In product editing, drag a model preview to set its saved starting view and choose its hover-rotation direction. On the storefront, hover over a model to rotate it, or drag to orbit; releasing a drag returns it to its saved starting view. Mark products as featured to include them in the storefront carousel, which advances every five seconds; best sellers are also included. This prototype does not include a Sanity connection, user accounts, or a shared database.
