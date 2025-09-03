import config from '../config';
import fetch from 'node-fetch';
import { UniFiClientsResponse, AuthorizeGuestAccessResponse, AuthorizeGuestAccessRequest } from '../types';

class UniFiService {
  private static instance: UniFiService | null = null;
  private baseUrl: string;
  private api_key: string;
  private site: string;
  private authorizationDuration: number;

  private constructor() {
    this.baseUrl = config.unifi.controllerUrl;
    this.api_key = config.unifi.api_key;
    this.site = config.unifi.site;
    this.authorizationDuration = config.unifi.authorizationDuration;

    if (!this.baseUrl || !this.api_key || !this.site || !this.authorizationDuration) {
      console.debug('Configuration UniFi manquante:', {
        baseUrl: this.baseUrl,
        api_key: this.api_key,
        site: this.site,
        authorizationDuration: this.authorizationDuration
      });

      throw new Error('Configuration UniFi manquante. Veuillez définir UNIFI_CONTROLLER_URL, UNIFI_API_KEY, UNIFI_SITE et UNIFI_AUTH_DURATION.');
    }
  }

  public static getInstance(): UniFiService {
    if (!UniFiService.instance) {
      UniFiService.instance = new UniFiService();
    }
    return UniFiService.instance;
  }

  /**
   * Recherche un client UniFi par son adresse MAC
   * @param macAddress L'adresse MAC du client à rechercher (format XX:XX:XX:XX:XX:XX)
   * @returns L'ID du client UniFi s'il est trouvé, null sinon
   */
  public async findClientByMacAddress(macAddress: string): Promise<string | null> {
    try {
      // Encode l'adresse MAC pour l'URL (remplace : par %3A)
      const encodedMacAddress = encodeURIComponent(`'${macAddress}'`);
      
      // Construit l'URL avec le filtre
      const url = `${this.baseUrl}/proxy/network/integration/v1/sites/${this.site}/clients?filter=macAddress.eq(${encodedMacAddress})`;
      
      const options = {
        method: 'GET',
        headers: {
          'x-api-key': this.api_key,
          'accept': 'application/json'
        }
      };

      const response = await fetch(url, options);
      
      if (!response.ok) {
        throw new Error(`Erreur HTTP: ${response.status} ${response.statusText}`);
      }
      
      const data = await response.json() as UniFiClientsResponse;
      
      // Retourne l'ID du premier client trouvé, ou null si aucun client n'est trouvé
      if (data.data && data.data.length > 0) {
        return data.data[0].id;
      }
      
      return null;
      
    } catch (error) {
      console.error('Erreur lors de la recherche du client UniFi:', error);
      throw error;
    }
  }

  /**
   * Autorise l'accès guest d'un client UniFi
   * @param clientId L'ID du client UniFi à autoriser
   * @param timeLimitMinutes Durée d'autorisation en minutes (optionnel, utilise la configuration par défaut)
   * @returns Les détails de l'autorisation accordée
   */
  public async authorizeGuestAccess(clientId: string): Promise<AuthorizeGuestAccessResponse> {
    try {
      const url = `${this.baseUrl}/proxy/network/integration/v1/sites/${this.site}/clients/${clientId}/actions`;
      
      const requestBody: AuthorizeGuestAccessRequest = {
        action: 'AUTHORIZE_GUEST_ACCESS',
        timeLimitMinutes: this.authorizationDuration
      };
      
      const options = {
        method: 'POST',
        headers: {
          'x-api-key': this.api_key,
          'accept': 'application/json',
          'content-type': 'application/json'
        },
        body: JSON.stringify(requestBody)
      };

      const response = await fetch(url, options);
      
      if (!response.ok) {
        throw new Error(`Erreur HTTP: ${response.status} ${response.statusText}`);
      }
      
      const data = await response.json() as AuthorizeGuestAccessResponse;
      
      console.log(`Client ${clientId} autorisé avec succès jusqu'au ${data.grantedAuthorization.expiresAt}`);
      
      return data;
      
    } catch (error) {
      console.error('Erreur lors de l\'autorisation du client UniFi:', error);
      throw error;
    }
  }


}
export default UniFiService;
