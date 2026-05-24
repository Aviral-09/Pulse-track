import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
    plugins: [react(), tailwindcss()],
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
