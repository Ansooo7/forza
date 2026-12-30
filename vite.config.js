import { defineConfig } from 'vite';
import basicSsl from '@vitejs/plugin-basic-ssl';
// Phones only share tilt data with HTTPS pages.
export default defineConfig(({ mode }) => ({ plugins: mode === 'mobile' ? [basicSsl()] : [] }));
