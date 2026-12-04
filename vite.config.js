import { defineConfig } from 'vite';

// base relativa: o build funciona tanto em domínio próprio quanto em
// github.io/<repositorio>/ sem reescrever caminhos.
export default defineConfig({
  base: './',
  build: {
    assetsInlineLimit: 0,
  },
});
