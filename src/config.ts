// Configuration de l'application
export const config = {
  // Port du serveur
  port: process.env.PORT || 3000,
  
  // Configuration de l'environnement
  env: process.env.NODE_ENV || 'development',
  
  // Configuration du portail captif
  portal: {
    title: 'Portail Captif HomeLab',
    subtitle: 'Veuillez vous identifier pour accéder à Internet',
    
    // Délai de traitement simulé (en ms)
    processingDelay: 500,
    
    // Intervalle de vérification du statut (en ms)
    statusCheckInterval: 5000,
    
    // Durée de validité d'une session (en minutes)
    sessionDuration: 60
  },
  
  // Configuration Telegram
  telegram: {
    botToken: process.env.TELEGRAM_BOT_TOKEN || '',
    adminUserId: process.env.TELEGRAM_ADMIN_USER_ID || ''
  },

  // Configuration UniFi
  unifi: {
    controllerUrl: process.env.UNIFI_CONTROLLER_URL || 'https://192.168.1.1:8443',
    api_key: process.env.UNIFI_API_KEY || '',
    site: process.env.UNIFI_SITE || 'default',
    authorizationDuration: parseInt(process.env.UNIFI_AUTH_DURATION || '480'), // 8h par défaut
  },
  
  // Configuration de la validation
  validation: {
    username: {
      minLength: 1,
      maxLength: 50,
      pattern: /^[a-zA-Z0-9._-]+$/
    },
    browser: {
      maxLength: 100
    },
    os: {
      maxLength: 100
    }
  },
  
  // Configuration des logs
  logging: {
    enabled: true,
    level: 'info'
  }
}

export default config
