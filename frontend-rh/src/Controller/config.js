
const CONFIG = {
   
    API_URL: 'http://127.0.0.1:3000',
    
    STORAGE_KEYS: {
        TOKEN: 'access_token',
        USER: 'user',
        IS_LOGGED_IN: 'is_logged_in',
        THEME: 'hr_theme_preference'
    },
    
   
    ROLES: {
        ADMIN: 'admin',
        RH: 'rh',
        EMPLOYEE: 'employee'
    },

   
    ROUTES: {
        LOGIN: 'login.html',
        DASHBOARD_RH: 'dashboard-rh.html',
        DASHBOARD_EMPLOYEE: 'dashboard-employe.html',
        MY_ATTENDANCE: 'mes-presences.html'
    },

    ERRORS: {
        NETWORK: '❌ Serveur injoignable. Vérifiez le backend NestJS (Port 3000).',
        UNAUTHORIZED: '🔒 Session expirée. Redirection vers la page de connexion...',
        FORBIDDEN: '⛔ Accès refusé : permissions insuffisantes.'
    }
};


Object.freeze(CONFIG);
Object.freeze(CONFIG.STORAGE_KEYS);
Object.freeze(CONFIG.ROUTES);

window.CONFIG = CONFIG;

console.log('✅ Configuration HR System chargée');