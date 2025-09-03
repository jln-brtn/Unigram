import { Hono } from 'hono'
import { LoginRequestSchema } from '../schemas/validation'
import { generateRequestId, isValidRequestId, getClientIP } from '../utils'
import config from '../config'
import TelegramService from '../services/telegram'
import UniFiService from '../services/unifi'
import { LoginRequestData } from '../types'

const api = new Hono()

// Initialiser les services
let telegramService: TelegramService | null = null;
let unifiService: UniFiService | null = null;

try {
  if (config.telegram.botToken && config.telegram.adminUserId) {
    telegramService = TelegramService.getInstance();
    console.log('✅ Service Telegram initialisé avec succès');
    
    // Nettoyer les anciennes demandes toutes les 10 minutes
    setInterval(() => {
      telegramService?.cleanupOldRequests();
    }, 10 * 60 * 1000);
  } else {
    console.warn('⚠️  Configuration Telegram manquante. Le bot ne sera pas disponible.');
    console.warn('   Définissez TELEGRAM_BOT_TOKEN et TELEGRAM_ADMIN_USER_ID pour activer le bot.');
  }
} catch (error) {
  console.error('❌ Erreur lors de l\'initialisation du service Telegram:', error);
  telegramService = null;
}

try {
  if (config.unifi.controllerUrl && config.unifi.api_key && config.unifi.site && config.unifi.authorizationDuration) {
    unifiService = UniFiService.getInstance();
    console.log('✅ Service UniFi initialisé avec succès');
  } else {
    console.warn('⚠️  Configuration UniFi manquante. L\'intégration ne sera pas disponible.');
    console.warn('    Définissez UNIFI_CONTROLLER_URL, UNIFI_API_KEY, UNIFI_SITE, UNIFI_STRICT_SSL et UNIFI_AUTH_DURATION pour activer UniFi.');
  }
} catch (error) {
  console.error('❌ Erreur lors de l\'initialisation du service UniFi:', error);
  unifiService = null;
}

// Route pour recevoir les demandes de connexion
api.post('/login', async (c) => {
  try {
    // Récupérer les données JSON du body
    const body = await c.req.json()
    
    // Valider les données avec Zod
    const validatedData = LoginRequestSchema.parse(body)
    
    // Générer un ID unique pour la demande
    const requestId = generateRequestId()
    
    // Préparer les données complètes de la demande
    const loginRequestData: LoginRequestData = {
      ...validatedData,
      requestId,
      ssid: validatedData.ssid || '',
      timestamp: validatedData.timestamp || new Date().toISOString(),
      redirectUrl: validatedData.redirectUrl || ''
    }
    
    // Logger l'événement
    console.log('📝 Nouvelle demande de connexion:', )
    
    // Envoyer la demande via Telegram si le service est disponible
    if (telegramService) {
      try {
        await telegramService.sendLoginRequest(loginRequestData);
        console.log(`📱 Demande envoyée via Telegram pour la requête ${requestId}`);
      } catch (telegramError) {
        console.error('❌ Erreur lors de l\'envoi Telegram:', telegramError);
        // Continue même si Telegram échoue
      }
    } else {
      console.warn('⚠️  Service Telegram non disponible - demande non envoyée au bot');
    }
    
    // Simuler un délai de traitement
    await new Promise(resolve => setTimeout(resolve, config.portal.processingDelay))
    
    // Retourner une réponse de succès
    return c.json({
      success: true,
      message: 'Demande d\'accès reçue avec succès',
      requestId,
      status: 'pending',
      sessionId: loginRequestData.requestId
    }, 200)
    
  } catch (error) {
    console.error('❌ Erreur lors du traitement de la demande de connexion:', error);
    
    // Gérer les erreurs de validation Zod
    if (error instanceof Error && 'issues' in error) {
      return c.json({
        success: false,
        message: 'Données invalides',
        errors: (error as any).issues.map((issue: any) => ({
          field: issue.path.join('.'),
          message: issue.message
        }))
      }, 400);
    }
    
    return c.json({
      success: false,
      message: 'Erreur interne du serveur'
    }, 500);
  }
})

// Route pour vérifier le statut d'une demande
api.get('/status/:requestId', (c) => {
  const requestId = c.req.param('requestId')
  
  // Validation du requestId
  if (!requestId || !isValidRequestId(requestId)) {
    return c.json({
      success: false,
      message: 'ID de demande invalide'
    }, 400)
  }
  
  // Vérifier le statut avec le service Telegram si disponible
  let status = 'pending';
  let message = 'Votre demande est en cours de traitement';
  
  if (telegramService) {
    const telegramStatus = telegramService.getRequestStatus(requestId);
    if (telegramStatus) {
      status = telegramStatus;
      switch (status) {
        case 'approved':
          message = 'Votre demande a été approuvée. Accès autorisé.';
          break;
        case 'rejected':
          message = 'Votre demande a été rejetée. Accès refusé.';
          break;
        case 'pending':
        default:
          message = 'Votre demande est en cours de traitement';
          break;
      }
    } else {
      // Demande non trouvée dans le service Telegram
      status = 'unknown';
      message = 'Demande non trouvée ou expirée';
    }
  } else {
    console.warn('⚠️  Service Telegram non disponible pour vérifier le statut');
  }
  
  return c.json({
    requestId,
    status,
    message,
    timestamp: new Date().toISOString()
  })
})

export default api
