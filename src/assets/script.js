// Fonction pour détecter le navigateur
function detectBrowser() {
  const userAgent = navigator.userAgent;
  
  if (userAgent.includes('Firefox')) {
    const version = userAgent.match(/Firefox\/(\d+)/);
    return `Firefox ${version ? version[1] : ''}`;
  } else if (userAgent.includes('Chrome') && !userAgent.includes('Edg')) {
    const version = userAgent.match(/Chrome\/(\d+)/);
    return `Chrome ${version ? version[1] : ''}`;
  } else if (userAgent.includes('Safari') && !userAgent.includes('Chrome')) {
    const version = userAgent.match(/Version\/(\d+)/);
    return `Safari ${version ? version[1] : ''}`;
  } else if (userAgent.includes('Edg')) {
    const version = userAgent.match(/Edg\/(\d+)/);
    return `Edge ${version ? version[1] : ''}`;
  } else if (userAgent.includes('Opera') || userAgent.includes('OPR')) {
    const version = userAgent.match(/(?:Opera|OPR)\/(\d+)/);
    return `Opera ${version ? version[1] : ''}`;
  }
  
  return 'Navigateur inconnu';
}

// Fonction pour détecter l'OS
function detectOS() {
  const userAgent = navigator.userAgent;
  const platform = navigator.platform;
  
  if (userAgent.includes('Windows NT')) {
    const version = userAgent.match(/Windows NT (\d+\.\d+)/);
    const versionMap = {
      '10.0': '10/11',
      '6.3': '8.1',
      '6.2': '8',
      '6.1': '7'
    };
    const windowsVersion = version ? versionMap[version[1]] || version[1] : '';
    return `Windows ${windowsVersion}`;
  } else if (userAgent.includes('Mac OS X')) {
    const version = userAgent.match(/Mac OS X (\d+[._]\d+)/);
    const macVersion = version ? version[1].replace('_', '.') : '';
    return `macOS ${macVersion}`;
  } else if (userAgent.includes('Linux')) {
    if (userAgent.includes('Android')) {
      const version = userAgent.match(/Android (\d+)/);
      return `Android ${version ? version[1] : ''}`;
    }
    return 'Linux';
  } else if (userAgent.includes('iPhone') || userAgent.includes('iPad')) {
    const version = userAgent.match(/OS (\d+_\d+)/);
    const iosVersion = version ? version[1].replace('_', '.') : '';
    return `iOS ${iosVersion}`;
  }
  
  return platform || 'OS inconnu';
}

// Gestion du formulaire
document.addEventListener('DOMContentLoaded', function() {
  document.getElementById('loginForm').addEventListener('submit', async function(e) {
    e.preventDefault();
    
    const username = document.getElementById('username').value.trim();
    
    if (!username) {
      alert('Veuillez saisir votre nom d\'utilisateur');
      return;
    }
    
    // Afficher le spinner et désactiver le bouton
    const submitBtn = document.getElementById('submitBtn');
    const spinner = document.getElementById('spinner');
    const btnText = document.getElementById('btnText');
    const waitingMessage = document.getElementById('waitingMessage');
    const usernameInput = document.getElementById('username');
    
    submitBtn.disabled = true;
    spinner.style.display = 'inline-block';
    btnText.textContent = 'Envoi en cours...';
    usernameInput.disabled = true;
    
    try {
      // Préparer les données à envoyer
      const requestData = {
        username: username,
        browser: detectBrowser(),
        os: detectOS(),
        ap: window.unifiData?.ap || null,
        id: window.unifiData?.id || null,
        ssid: window.unifiData?.ssid || null,
        timestamp: window.unifiData?.timestamp || null,
        redirectUrl: window.unifiData?.redirectUrl || null
      };
      
      console.log('Envoi de la demande d\'accès:', requestData);
      
      // Envoyer la demande au serveur
      const response = await fetch('/api/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestData)
      });
      
      const result = await response.json();
      
      if (response.ok && result.success) {
        // Succès
        btnText.textContent = 'En attente de validation';
        waitingMessage.style.display = 'block';
        
        console.log('Demande envoyée avec succès:', result);
        
        // Optionnel : vérifier périodiquement le statut
        if (result.requestId) {
          checkRequestStatus(result.requestId);
        }
        
      } else {
        // Erreur côté serveur
        throw new Error(result.message || 'Erreur lors de l\'envoi de la demande');
      }
      
    } catch (error) {
      console.error('Erreur lors de l\'envoi:', error);
      
      // Réactiver le formulaire en cas d'erreur
      submitBtn.disabled = false;
      spinner.style.display = 'none';
      btnText.textContent = 'Demander l\'accès';
      usernameInput.disabled = false;
      
      // Afficher l'erreur à l'utilisateur
      alert('Erreur lors de l\'envoi de la demande: ' + error.message);
    }
  });
});

// Fonction pour vérifier le statut de la demande
async function checkRequestStatus(requestId) {
  try {
    const response = await fetch(`/api/status/${requestId}`);
    const result = await response.json();
    
    console.log('Statut de la demande:', result);
    
    // Vous pouvez ici mettre à jour l'interface selon le statut
    if (result.status === 'approved') {
      // Rediriger ou afficher un message de succès
      window.location.href = '/success';
    } else if (result.status === 'rejected') {
      // Afficher un message de refus
      window.location.href = '/denied';
    } else {
      // Status pending - vérifier à nouveau dans quelques secondes
      setTimeout(() => checkRequestStatus(requestId), 5000);
    }
    
  } catch (error) {
    console.error('Erreur lors de la vérification du statut:', error);
  }
}
