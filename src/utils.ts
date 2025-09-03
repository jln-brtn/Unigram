// Utilitaires pour l'application

/**
 * Génère un ID unique pour les demandes
 */
export function generateRequestId(): string {
  return `REQ-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
}

/**
 * Valide un ID de demande
 */
export function isValidRequestId(requestId: string): boolean {
  return /^REQ-\d+-[a-z0-9]+$/.test(requestId)
}
