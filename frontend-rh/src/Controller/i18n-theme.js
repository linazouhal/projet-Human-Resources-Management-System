

const API_URL = window.CONFIG?.API_URL || 'http://localhost:3000';


const translations = {
    fr: {
        'nav.dashboard': 'Tableau de bord',
        'nav.info': 'Mes informations',
        'nav.attendance': 'Mes présences',
        'nav.leaves': 'Mes congés',
        'nav.payslips': 'Mes bulletins',
        'nav.settings': 'Paramètres',
        'nav.logout': 'Déconnexion',
        'settings.title': 'Mes Paramètres',
        'settings.subtitle': 'Gérez vos préférences et votre compte',
        'pref.theme': 'Thème',
        'pref.themeLight': '☀️ Clair',
        'pref.themeDark': '🌙 Sombre',
        'pref.themeAuto': '🔄 Automatique',
        'msg.prefSaved': 'Préférences sauvegardées',
       
    },
    en: {
        'nav.dashboard': 'Dashboard',
        'nav.settings': 'Settings',
        'pref.theme': 'Theme',
        'pref.themeLight': '☀️ Light',
        'pref.themeDark': '🌙 Dark',
        'pref.themeAuto': '🔄 Auto',
        'msg.prefSaved': 'Preferences saved',
        
    }

};

let currentLanguage = localStorage.getItem('user_language') || 'fr';


function t(key) {
    return translations[currentLanguage]?.[key] || translations['fr'][key] || key;
}


function applyTranslations() {
    document.querySelectorAll('[data-i18n]').forEach(element => {
        const key = element.getAttribute('data-i18n');
        const translation = t(key);
        
        if (element.tagName === 'INPUT' || element.tagName === 'TEXTAREA') {
            element.placeholder = translation;
        } else {
            element.textContent = translation;
        }
    });
    
    const languageSelect = document.getElementById('languageSelect');
    if (languageSelect) languageSelect.value = currentLanguage;
}


function applyTheme(theme) {
    const html = document.documentElement;
    const body = document.body;
    
   
    html.classList.remove('dark-theme', 'light-theme');
    body.classList.remove('dark-theme', 'light-theme');
    
    let effectiveTheme = theme;
    if (theme === 'auto') {
        effectiveTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    
    if (effectiveTheme === 'dark') {
        html.classList.add('dark-theme');
        body.classList.add('dark-theme');
    } else {
        html.classList.add('light-theme');
        body.classList.add('light-theme');
    }
    
    localStorage.setItem('user_theme', theme);
}


function loadPreferences() {
    
    currentLanguage = localStorage.getItem('user_language') || 'fr';
    applyTranslations();
    
  
    const savedTheme = localStorage.getItem('user_theme') || 'auto';
    applyTheme(savedTheme);
    
    const themeSelect = document.getElementById('themeSelect');
    if (themeSelect) themeSelect.value = savedTheme;
}


document.addEventListener('DOMContentLoaded', () => {
    loadPreferences();
    
 
    document.getElementById('languageSelect')?.addEventListener('change', (e) => {
        currentLanguage = e.target.value;
        localStorage.setItem('user_language', currentLanguage);
        applyTranslations();
    });
    
    document.getElementById('themeSelect')?.addEventListener('change', (e) => {
        applyTheme(e.target.value);
    });

    
    document.getElementById('savePrefsBtn')?.addEventListener('click', () => {
       
        alert(t('msg.prefSaved'));
    });
});


window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    if (localStorage.getItem('user_theme') === 'auto') {
        applyTheme('auto');
    }
});