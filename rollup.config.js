import resolve from '@rollup/plugin-node-resolve';
import terser from '@rollup/plugin-terser';
import { gzipSync } from 'node:zlib';

export default {
  input: 'src/index.js',
  output: {
    file: 'dist/soundflow-card.js',
    format: 'es',
    sourcemap: false
  },
  plugins: [
    resolve(),
    terser({
      format: { comments: false },
      compress: { drop_console: true }
    }),
    {
      name: 'soundflow-gzip',
      generateBundle(_options, bundle) {
        const card = bundle['soundflow-card.js'];
        this.emitFile({
          type: 'asset',
          fileName: 'soundflow-card.js.gz',
          source: gzipSync(card.code, { level: 9 })
        });
      }
    }
  ]
};
