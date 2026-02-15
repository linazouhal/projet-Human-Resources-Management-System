
(function() {
    'use strict';

    const path = window.location.pathname;
    const currentPage = path.split('/').pop().toLowerCase() || 'index.html';

    const publicPages = ['login.html', 'inscription.html', 'index.html', ''];
    
    const rhPages = [
        'dashboard-rh.html', 
        'employees.html', 
        'departments.html', 
        'leaves.html', 
        'rapports-rh.html',
        'recrutement.html',
        'parametres-rh.html'
    ];

    const employeePages = [
        'dashboard-employe.html', 
        'mes-informations.html', 
        'mes-presences.html', 
        'mes-conges.html',
        'mes-bulletins.html',
        'modifier-profil.html',
        'parametre-employe.html'
    ];

    const isPublicPage = publicPages.some(page => currentPage === page || currentPage === '');

  
    if (isPublicPage) {
        console.log('✅ Page publique - Accès libre');
        return; 
    }

    const token = localStorage.getItem('access_token');
    const userRaw = localStorage.getItem('user');

    
    if (!token || !userRaw) {
        console.warn('🚫 Non authentifié - Redirection login');
        localStorage.clear();
        window.location.replace('login.html');
        return;
    }

    try {
        const user = JSON.parse(userRaw);
        const role = user.role?.toLowerCase();

        const isRhPage = rhPages.includes(currentPage);
        const isEmployeePage = employeePages.includes(currentPage);

       
        if (isRhPage && role !== 'admin' && role !== 'rh') {
            console.error('🚫 Accès RH refusé');
            alert('⚠️ Accès réservé au personnel administratif.');
            window.location.replace('dashboard-employe.html');
            return;
        }

    } catch (error) {
        console.error('❌ Session corrompue');
        localStorage.clear();
        window.location.replace('login.html');
        return;
    }

  
    window.logout = function() {
        if (confirm('🚪 Voulez-vous vraiment vous déconnecter ?')) {
            localStorage.clear();
            window.location.replace('login.html');
        }
    };

   
    window.displayUserInfo = function() {
        try {
            const user = JSON.parse(localStorage.getItem('user') || '{}');
            if (!user.firstName) return;

            const userProfileEl = document.querySelector('.user-profile, .logo-icon-user');
            if (userProfileEl) {
                const initials = (user.firstName[0] + user.lastName[0]).toUpperCase();
                userProfileEl.textContent = initials;
            }

          
            const userNameEls = document.querySelectorAll('.user-name, #welcome-text-name');
            userNameEls.forEach(el => {
                el.textContent = `${user.firstName} ${user.lastName}`;
            });

            const userRoleEls = document.querySelectorAll('.user-role');
            const roleMap = {
                'admin': 'Administrateur',
                'rh': 'Responsable RH',
                'employee': 'Employé',
                'employe': 'Employé'
            };
            
            userRoleEls.forEach(el => {
                el.textContent = roleMap[user.role.toLowerCase()] || user.role;
            });

        } catch (e) {
            console.error('Err Display:', e);
        }
    };

   
    const initLogoutBtn = () => {
        const logoutBtn = document.getElementById('logoutBtn');
        if (logoutBtn) {
            logoutBtn.addEventListener('click', (e) => {
                e.preventDefault();
                window.logout();
            });
        }
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            window.displayUserInfo();
            initLogoutBtn();
        });
    } else {
        window.displayUserInfo();
        initLogoutBtn();
    }

    console.log('✅ Auth Guard : Protection active pour', currentPage);
})();