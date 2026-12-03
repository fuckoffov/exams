import { cp, mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const from = new URL('../node_modules/@code-playpad/csharp-toolchain/dist/', import.meta.url)
const to = new URL('../public/compiler/', import.meta.url)
await mkdir(to, { recursive: true })
await cp(fileURLToPath(from), fileURLToPath(to), { recursive: true })
