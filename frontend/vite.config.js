import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react-swc'
import fs from 'fs';

// https://vitejs.dev/config/
export default defineConfig( ({ command }) => ({
    plugins: [react()],
    server: {
        host: '127.0.0.1',
        port: 5175,
        strictPort: true,
        // Only for `vite` on the server. Building the page needs no certificate.
        https: command === 'serve' ? {
            key: fs.readFileSync( '/var/apps/credo/corgi/store/live/oaivars.com/privkey.pem' ),
            cert: fs.readFileSync( '/var/apps/credo/corgi/store/live/oaivars.com/fullchain.pem' ),
        } : undefined,
        origin: 'https://oai.moxtome.com',
        proxy: {
            '/api': {
                target: 'https://127.0.0.1:3003',
                secure: false,
                changeOrigin: false
            }
        },
      headers: {
        //        'Content-Security-Policy': "script-src 'self' 'unsafe-inline' https://www.google.com/recaptcha/ https://www.gstatic.com/recaptcha/",
        //        'Content-Security-Policy': "frame-src 'self' 'unsafe-inline' https://www.google.com/recaptcha/ https://www.gstatic.com/recaptcha/;"
      }
      
    }
}))
