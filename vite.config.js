import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import { createPortfolioApp } from './server/portfolio.mjs'

function mountPortfolio(server) {
  const env = loadEnv(server.config.mode, server.config.root, ['ADMIN_', 'PORTFOLIO_'])
  const app = createPortfolioApp({ password: env.ADMIN_PASSWORD, directory: env.PORTFOLIO_DIR })
  server.middlewares.use((req, res, next) => {
    if (/^\/(api\/(admin|contact)|uploads|portfolio\.json|resume\.pdf)([/?]|$)/.test(req.url)) {
      return app(req, res, next)
    }
    next()
  })
}

export default defineConfig({
  base: '/',
  devtools: false,
  server: {
    fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/portfolio-inbox.local*'] },
    watch: { ignored: ['**/portfolio-inbox.local*', '**/public/uploads/**', '**/public/portfolio.json*', '**/public/resume.pdf*'] },
  },
  plugins: [
    react(),
    { name: 'portfolio-api', configureServer: mountPortfolio, configurePreviewServer: mountPortfolio },
  ],
})
