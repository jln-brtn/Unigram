import { Hono } from 'hono'
import { serveStatic } from 'hono/bun'
import { errorHandler, requestLogger } from './middleware'
import routes from './routes'
import TelegramService from './services/telegram'

const app = new Hono()

// Appliquer les middlewares globaux
app.use('*', requestLogger)
app.use('*', errorHandler)

// Servir les fichiers statiques (CSS, JS)
app.use('/assets/*', serveStatic({ root: './src' }))

// Monter toutes les routes
app.route('/', routes)

// Route de fallback pour les 404
app.notFound((c) => {
  return c.html(`
    <!DOCTYPE html>
    <html lang="fr">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Page non trouvée</title>
      <link rel="stylesheet" href="/assets/styles.css">
    </head>
    <body>
      <div class="container">
        <div class="logo">🔍</div>
        <h1>Page non trouvée</h1>
        <p class="subtitle">La page que vous cherchez n'existe pas.</p>
        <button onclick="window.location.href='/'" class="submit-btn">Retour à l'accueil</button>
      </div>
    </body>
    </html>
  `, 404)
})

// Gestion d'arrêt propre
process.on('SIGINT', async () => {
  console.log('\n🔄 Arrêt du serveur en cours...');
  try {
    const telegramService = TelegramService.getInstance();
    await telegramService.shutdown();
    console.log('✅ Service Telegram arrêté proprement');
  } catch (error) {
    console.error('❌ Erreur lors de l\'arrêt du service Telegram:', error);
  }
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('\n🔄 Arrêt du serveur en cours...');
  try {
    const telegramService = TelegramService.getInstance();
    await telegramService.shutdown();
    console.log('✅ Service Telegram arrêté proprement');
  } catch (error) {
    console.error('❌ Erreur lors de l\'arrêt du service Telegram:', error);
  }
  process.exit(0);
});

export default app
