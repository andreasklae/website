// npm run build:check
//
// A production build that writes nothing, to see that there is one. The real one
// also copies 1.5 GB of public files.

import { build } from 'vite'

await build({ logLevel: 'warn', build: { write: false, copyPublicDir: false } })
console.log('It builds.')
