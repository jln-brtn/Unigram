import TelegramBot from 'node-telegram-bot-api';
import config from '../config';
import UniFiService from './unifi';
import { LoginRequestData } from '../types';

interface LoginRequestDataSended extends LoginRequestData {
  status?: 'pending' | 'approved' | 'rejected';
  decidedAt?: string;
}

class TelegramService {
  private static instance: TelegramService | null = null;
  private bot: TelegramBot;
  private adminUserId: string;
  private pendingRequests: Map<string, LoginRequestDataSended>;
  private isPolling: boolean = false;

  private constructor() {
    if (!config.telegram.botToken || !config.telegram.adminUserId) {
      throw new Error('Configuration Telegram manquante. Veuillez définir TELEGRAM_BOT_TOKEN et TELEGRAM_ADMIN_USER_ID dans les variables d\'environnement.');
    }

    this.bot = new TelegramBot(config.telegram.botToken, { polling: false });
    this.adminUserId = config.telegram.adminUserId;
    this.pendingRequests = new Map();

    this.initializeBot();
  }

  public static getInstance(): TelegramService {
    if (!TelegramService.instance) {
      TelegramService.instance = new TelegramService();
    }
    return TelegramService.instance;
  }

  private async initializeBot(): Promise<void> {
    try {
      // Arrêter tout polling existant
      await this.stopPolling();
      
      // S'assurer qu'aucun webhook n'est configuré
      await this.clearWebhook();
      
      // Démarrer le polling
      await this.startPolling();
      
      this.setupHandlers();
      console.log('🤖 Bot Telegram initialisé avec succès');
    } catch (error) {
      console.error('❌ Erreur lors de l\'initialisation du bot Telegram:', error);
      throw error;
    }
  }

  private async clearWebhook(): Promise<void> {
    try {
      await this.bot.deleteWebHook();
      console.log('🧹 Webhook Telegram supprimé (si configuré)');
    } catch (error) {
      console.warn('⚠️  Erreur lors de la suppression du webhook:', error);
    }
  }

  private async startPolling(): Promise<void> {
    if (this.isPolling) {
      console.log('⚠️  Polling déjà actif');
      return;
    }

    try {
      await this.bot.startPolling();
      this.isPolling = true;
      console.log('📡 Polling Telegram démarré');
    } catch (error) {
      console.error('❌ Erreur lors du démarrage du polling:', error);
      throw error;
    }
  }

  private async stopPolling(): Promise<void> {
    if (!this.isPolling) {
      return;
    }

    try {
      await this.bot.stopPolling();
      this.isPolling = false;
      console.log('🛑 Polling Telegram arrêté');
    } catch (error) {
      console.warn('⚠️  Erreur lors de l\'arrêt du polling:', error);
    }
  }

  private setupHandlers(): void {
    // Gestion des callbacks des boutons inline
    this.bot.on('callback_query', async (callbackQuery: TelegramBot.CallbackQuery) => {
      const chatId = callbackQuery.message?.chat.id;
      const data = callbackQuery.data;
      const messageId = callbackQuery.message?.message_id;

      if (!chatId || !data || !messageId) return;

      // Vérifier que la requête provient de l'admin
      if (chatId.toString() !== this.adminUserId) {
        await this.bot.answerCallbackQuery(callbackQuery.id, {
          text: 'Accès non autorisé',
          show_alert: true
        });
        return;
      }

      try {
        const [action, requestId] = data.split(':');
        
        if (action === 'approve' || action === 'reject') {
          await this.handleLoginDecision(requestId, action === 'approve', callbackQuery.id);
          
          // Mettre à jour le message pour indiquer que la décision a été prise
          const status = action === 'approve' ? '✅ APPROUVÉE' : '❌ REJETÉE';
          const requestData = this.pendingRequests.get(requestId);
          
          if (requestData) {
            const updatedText = this.formatLoginMessage(requestData) + `\n\n🔹 **Statut**: ${status}`;
            
            await this.bot.editMessageText(updatedText, {
              chat_id: chatId,
              message_id: messageId,
              parse_mode: 'Markdown',
              reply_markup: undefined // Supprimer les boutons
            });
          }
        }
      } catch (error) {
        console.error('Erreur lors du traitement de la callback query:', error);
        await this.bot.answerCallbackQuery(callbackQuery.id, {
          text: 'Erreur lors du traitement de la demande',
          show_alert: true
        });
      }
    });

    // Gestion des commandes
    this.bot.onText(/\/start/, (msg: TelegramBot.Message) => {
      const chatId = msg.chat.id;
      
      if (chatId.toString() === this.adminUserId) {
        this.bot.sendMessage(chatId, '🤖 Bot unigram Portal activé!\n\nVous recevrez les demandes de connexion ici et pourrez les approuver ou les rejeter.');
      } else {
        this.bot.sendMessage(chatId, 'Accès non autorisé. Ce bot est réservé à l\'administrateur du portail.');
      }
    });

    this.bot.onText(/\/status/, (msg: TelegramBot.Message) => {
      const chatId = msg.chat.id;
      
      if (chatId.toString() === this.adminUserId) {
        const pendingCount = this.pendingRequests.size;
        this.bot.sendMessage(chatId, `📊 **Statut du Bot**\n\n🔹 Demandes en attente: ${pendingCount}\n🔹 Bot opérationnel: ✅`, {
          parse_mode: 'Markdown'
        });
      }
    });
  }

  public async sendLoginRequest(requestData: LoginRequestData): Promise<void> {
    try {
      // Stocker la demande en attente
      this.pendingRequests.set(requestData.requestId, requestData);

      const message = this.formatLoginMessage(requestData);
      
      const keyboard: TelegramBot.InlineKeyboardMarkup = {
        inline_keyboard: [
          [
            { text: '✅ Approuver', callback_data: `approve:${requestData.requestId}` },
            { text: '❌ Rejeter', callback_data: `reject:${requestData.requestId}` }
          ]
        ]
      };

      await this.bot.sendMessage(this.adminUserId, message, {
        parse_mode: 'Markdown',
        reply_markup: keyboard
      });

      console.log(`Demande Telegram envoyée pour la requête ${requestData.requestId}`);
    } catch (error) {
      console.error('Erreur lors de l\'envoi de la demande Telegram:', error);
      throw error;
    }
  }

  private formatLoginMessage(requestData: LoginRequestData): string {
    let message = `🔐 **Nouvelle demande de connexion**

    👤 **Utilisateur**: ${requestData.username}
    🌐 **Navigateur**: ${requestData.browser}
    💻 **Système**: ${requestData.os}
    📡 **Adresse MAC**: ${requestData.id}`;

    return message;
  }

  private async handleLoginDecision(requestId: string, approved: boolean, callbackQueryId: string): Promise<void> {
    try {
      const requestData = this.pendingRequests.get(requestId);
      
      if (!requestData) {
        await this.bot.answerCallbackQuery(callbackQueryId, {
          text: 'Demande introuvable ou expirée',
          show_alert: true
        });
        return;
      }

      // Initialiser le service UniFi
      let unifiService: UniFiService | null = null;
      try {
        unifiService = UniFiService.getInstance();
      } catch (error) {
        console.warn('⚠️  Service UniFi non disponible:', error);
      }

      let unifiMessage = '';

      if (unifiService) {
        try {
          if (approved) {
            // Trouver le client UniFi par son adresse MAC
            const clientId = await unifiService.findClientByMacAddress(requestData.id);
            
            if (!clientId) {
              unifiMessage = '❌ Client UniFi non trouvé - action manuelle requise';
            } else {
              await unifiService.authorizeGuestAccess(clientId);
            }
          }
        } catch (unifiError) {
          console.error('❌ Erreur UniFi:', unifiError);
          unifiMessage = `❌ Erreur UniFi: ${unifiError}`;
        }
      } else {
        unifiMessage = '⚠️  Service UniFi non disponible - action manuelle requise';
      }

      // Mettre à jour le statut de la demande
      const status = approved ? 'approved' : 'rejected';
      requestData.status = status;
      requestData.decidedAt = new Date().toISOString();

      console.log(`Demande ${requestId} ${approved ? 'approuvée' : 'rejetée'} par l'admin`);
      console.log(`UniFi: ${unifiMessage}`);

      if (unifiMessage && unifiMessage !== '') {
        await this.bot.answerCallbackQuery(callbackQueryId, {
          text: unifiMessage,
          show_alert: true
        });
      } else {
        await this.bot.answerCallbackQuery(callbackQueryId);
      }

      // Supprimer de la liste des demandes en attente après un délai
      setTimeout(() => {
        this.pendingRequests.delete(requestId);
      }, 300000); // 5 minutes
      
    } catch (error) {
      console.error('Erreur lors du traitement de la décision:', error);
      await this.bot.answerCallbackQuery(callbackQueryId, {
        text: 'Erreur lors du traitement',
        show_alert: true
      });
    }
  }

  public getRequestStatus(requestId: string): string | null {
    const request = this.pendingRequests.get(requestId);
    return request ? request.status || 'pending' : null;
  }

  public isRequestPending(requestId: string): boolean {
    const request = this.pendingRequests.get(requestId);
    return Boolean(request && (!request.status || request.status === 'pending'));
  }

  // Méthode pour nettoyer les anciennes demandes
  public cleanupOldRequests(): void {
    const now = Date.now();
    const maxAge = 30 * 60 * 1000; // 30 minutes

    const requestsToDelete: string[] = [];
    
    this.pendingRequests.forEach((requestData, requestId) => {
      const requestTime = new Date(requestData.timestamp).getTime();
      if (now - requestTime > maxAge) {
        requestsToDelete.push(requestId);
      }
    });

    requestsToDelete.forEach(requestId => {
      this.pendingRequests.delete(requestId);
      console.log(`Demande expirée supprimée: ${requestId}`);
    });
  }

  // Méthode pour arrêter proprement le service
  public async shutdown(): Promise<void> {
    console.log('🔄 Arrêt du service Telegram...');
    await this.stopPolling();
    TelegramService.instance = null;
  }
}

export default TelegramService;
