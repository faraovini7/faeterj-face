import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
  // O repositório também tem o FaceCheck na raiz. Sem isto, o Next
  // trata o lockfile de cima como raiz do CineLista.
  turbopack: {
    root,
  },
};

export default nextConfig;
