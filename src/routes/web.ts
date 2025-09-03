import { Hono } from 'hono'
import { readFileSync } from 'fs'
import { join } from 'path'

const web = new Hono()

// Page principale du portail captif - format UniFi standard
web.get('/guest/s/default/', (c) => {
  try {
    // Récupérer les paramètres UniFi selon le format standard
    const ap = c.req.query('ap');        // MAC address du point d'accès
    const id = c.req.query('id');        // ID de session client
    const t = c.req.query('t');          // Timestamp
    const url = c.req.query('url');      // URL de redirection
    const ssid = c.req.query('ssid');    // Nom du réseau WiFi
    
    let htmlContent = readFileSync(join(__dirname, '../views', 'index.html'), 'utf-8')
    
    // Injecter les paramètres UniFi dans la page
    const unifiData = JSON.stringify({
      ap: ap || null,
      id: id || null,
      timestamp: t || null,
      redirectUrl: decodeURIComponent(url || ''),
      ssid: ssid || null
    });
    
    htmlContent = htmlContent.replace(
      '<script src="/assets/script.js"></script>',
      `<script>window.unifiData = ${unifiData};</script>\n  <script src="/assets/script.js"></script>`
    );
    
    return c.html(htmlContent)
  } catch (error) {
    console.error('Erreur lors de la lecture du fichier HTML:', error)
    return c.text('Erreur: Impossible de charger la page', 500)
  }
})

// Redirection de l'ancienne route vers la nouvelle version
web.get('/', (c) => {
  //retourne une page HTML
  return c.html(`
    <!DOCTYPE html>
    <html lang="fr">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Portail Captif</title>
      <link rel="stylesheet" href="/assets/styles.css">
    </head>
    <body>
      <div class="container">
        <h1>Portail Captif</h1>
        <p>Veuillez vous connecter pour accéder à Internet.</p>
      </div>
    </body>
    </html>
  `);
})

// Page de succès
web.get('/success', (c) => {
  return c.html(`
    <!DOCTYPE html>
    <html lang="fr">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Accès Autorisé</title>
      <link rel="stylesheet" href="/assets/styles.css">
    </head>
    <body>
      <div class="container">
        <div class="logo">✅</div>
        <h1>Accès Autorisé</h1>
        <p class="subtitle">Votre demande a été approuvée. Vous pouvez maintenant accéder à Internet.</p>
        <button onclick="window.location.href='https://www.qwant.com'" class="submit-btn">Fermer</button>
      </div>
    </body>
    </html>
  `)
})

// Page d'erreur ou de refus
web.get('/denied', (c) => {
  return c.html(`
    <!DOCTYPE html>
    <html lang="fr">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Accès Refusé</title>
      <link rel="stylesheet" href="/assets/styles.css">
    </head>
    <body>
      <div class="container">
        <div class="logo">❌</div>
        <h1>Accès Refusé</h1>
        <p class="subtitle">Votre demande d'accès a été refusée. Contactez l'administrateur pour plus d'informations.</p>
        <button onclick="window.location.href='https://www.qwant.com'" class="submit-btn">Fermer</button>
      </div>
    </body>
    </html>
  `)
})

export default web
