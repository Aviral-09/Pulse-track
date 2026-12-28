import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const sdkFile = fileURLToPath(new URL('./src/sdk/analytics.js', import.meta.url));
const sdkAsset = () => ({
    name: 'publish-pulsetrack-sdk',
    configureServer(server) {
        server.middlewares.use('/pulsetrack-sdk.js', (_req, res) => {
            res.setHeader('Content-Type', 'text/javascript');
            res.setHeader('Access-Control-Allow-Origin', '*');
            res.end(readFileSync(sdkFile, 'utf8'));
        });
    },
    generateBundle() {
        this.emitFile({ type: 'asset', fileName: 'pulsetrack-sdk.js', source: readFileSync(sdkFile, 'utf8') });
    }
});

export default defineConfig({
    plugins: [react(), tailwindcss(), sdkAsset()],
    // STABILIZED DEV SERVER CONFIGURATION
    server: {
        host: "localhost", // Force localhost instead of 0.0.0.0 to prevent ERR_NETWORK_CHANGED
        port: 5174,        // Standardize on 5174
        strictPort: false,  // Don't auto-switch ports if busy

        proxy: {
            '/api': {
                target: 'http://localhost:5000',
                changeOrigin: true,
                configure: (proxy, _options) => {
                    proxy.on('error', (err, _req, _res) => {
                        console.warn(`[vite proxy error]: ${err.message}`);
                    });
                }
            }
        },

        hmr: {
            overlay: false // Disable connection error overlay to prevent blocking UI
            // set to false to disable HMR completely if instability continues
        },

        watch: {
            usePolling: true, // Use polling to fix file watch issues on Windows/WSL/VPN
            interval: 1000,   // Poll every second (balance cpu/responsiveness)
        }
    },
});
