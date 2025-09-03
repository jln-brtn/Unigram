// Types pour l'application unigram Portal@

export interface LoginRequestData {
  username: string;
  browser: string;
  os: string;
  ap: string;
  id: string;
  ssid: string | undefined;
  timestamp: string;
  redirectUrl: string | undefined;
  requestId: string;
}

export interface UniFiClientAccess {
  type: 'GUEST' | 'USER';
  authorized: boolean;
}

export interface UniFiClient {
  type: 'WIRELESS' | 'WIRED';
  id: string;
  name: string;
  connectedAt: string;
  ipAddress: string;
  macAddress: string;
  uplinkDeviceId: string;
  access: UniFiClientAccess;
}

export interface UniFiClientsResponse {
  offset: number;
  limit: number;
  count: number;
  totalCount: number;
  data: UniFiClient[];
}

// Types pour l'autorisation d'accès guest
export interface GrantedAuthorization {
  authorizedAt: string;
  authorizationMethod: 'API' | 'MANUAL';
  expiresAt: string;
}

export interface AuthorizeGuestAccessResponse {
  action: 'AUTHORIZE_GUEST_ACCESS';
  grantedAuthorization: GrantedAuthorization;
}

export interface AuthorizeGuestAccessRequest {
  action: 'AUTHORIZE_GUEST_ACCESS';
  timeLimitMinutes: number;
}
