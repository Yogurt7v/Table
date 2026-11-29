import { defineConfig, type PluginOption } from 'vite';
import react from '@vitejs/plugin-react';
import { visualizer } from 'rollup-plugin-visualizer';
import path from 'path';

export default defineConfig(({ mode }) => {
  const plugins: PluginOption[] = [react()];

  if (mode !== 'test' && process.env.ANALYZE === '1') {
    plugins.push(
      visualizer({
        filename: 'pb_public/stats.html',
        gzipSize: true,
        brotliSize: true,
        template: 'treemap',
      }) as PluginOption,
    );
  }

  return {
    plugins,
    resolve: {
      alias: {
        '@': path.resolve(__dirname, 'src'),
      },
    },
    build: {
      outDir: 'pb_public',
      chunkSizeWarningLimit: 700,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (!id.includes('node_modules')) return;

            if (id.includes('@mantine') || id.includes('mantine-react-table')) {
              return 'mantine';
            }
            if (id.includes('@tanstack/react-query')) {
              return 'react-query';
            }
            if (id.includes('@tabler/icons-react')) {
              return 'icons';
            }
            if (
              id.includes('/react/') ||
              id.includes('/react-dom/') ||
              id.includes('/react-router') ||
              id.includes('/scheduler/')
            ) {
              return 'react-vendor';
            }
            if (id.includes('/dayjs/')) {
              return 'dayjs';
            }
            if (id.includes('/pocketbase/')) {
              return 'pocketbase';
            }
            if (id.includes('/@dnd-kit/')) {
              return 'dnd-kit';
            }

            return undefined;
          },
        },
      },
    },
  };
});
