let currentUser = null;


document.addEventListener('DOMContentLoaded', async () => {
    const userStr = localStorage.getItem('user');
    const token = localStorage.getItem('access_token');
    
    if (!userStr || !token) {
        window.location.href = 'login.html';
        return;
    }

    try {
        currentUser = JSON.parse(userStr);
        
       
        if (!currentUser || !currentUser.id) throw new Error("Profil invalide");

        applySavedPreferences();
        setupEventListeners();
        
       
        if (typeof window.displayUserInfo === 'function') window.displayUserInfo();
        
        
        await loadUserData(); 
    } catch (error) {
        console.error("❌ Erreur d'initialisation", error);
        localStorage.clear();
        window.location.href = 'login.html';
    }
});


function applySavedPreferences() {
    const prefs = JSON.parse(localStorage.getItem('user_ui_prefs') || '{}');
    
    if (prefs.theme === 'dark') {
        document.body.classList.add('dark-theme');
    }

    const syncMap = {
        'themeSelect': prefs.theme || 'light',
        'languageSelect': prefs.language || 'fr',
        'dateFormatSelect': prefs.dateFormat || 'DD/MM/YYYY'
    };

    Object.entries(syncMap).forEach(([id, val]) => {
        const el = document.getElementById(id);
        if (el) el.value = val;
    });

 
    const notifPrefs = JSON.parse(localStorage.getItem('user_notif_prefs') || '{}');
    ['emailNotif', 'pushNotif', 'leaveReminder', 'birthdayNotif'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.checked = !!notifPrefs[id];
    });
}

async function loadUserData() {
    try {
        const token = localStorage.getItem('access_token');
        const response = await fetch(`${API_URL}/users/${currentUser.id}`, {
            headers: { 
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) throw new Error("Erreur serveur");
        
        const user = await response.json();
        
        
        const fieldMap = {
            'firstName': user.firstName,
            'lastName': user.lastName,
            'email': user.email,
            'phone': user.phoneNumber || user.phone,
            'address': user.address,
            'city': user.city,
            'postalCode': user.postalCode
        };
        
        Object.entries(fieldMap).forEach(([id, value]) => {
            const el = document.getElementById(id);
            if (el) el.value = value || '';
        });

    } catch (error) {
        console.error("Erreur loadUserData:", error);
        showToast('❌ Erreur lors de la récupération des données', 'error');
    }
}


async function saveProfile(e) {
    e.preventDefault();
    const saveBtn = e.target.querySelector('button[type="submit"]');
    
    const formData = {
        firstName: document.getElementById('firstName').value.trim(),
        lastName: document.getElementById('lastName').value.trim(),
        email: document.getElementById('email').value.trim(),
        phoneNumber: document.getElementById('phone').value.trim(),
        address: document.getElementById('address').value.trim(),
        city: document.getElementById('city').value.trim(),
        postalCode: document.getElementById('postalCode').value.trim()
    };

    try {
        saveBtn.disabled = true;
        const token = localStorage.getItem('access_token');
        
        const response = await fetch(`${API_URL}/users/${currentUser.id}/profile`, {
            method: 'PATCH',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(formData)
        });

        const updatedUser = await response.json();

        if (response.ok) {
          
            const newUserObj = { ...currentUser, ...updatedUser };
            localStorage.setItem('user', JSON.stringify(newUserObj));
            currentUser = newUserObj;
            
            showToast('✅ Profil mis à jour !', 'success');
            if (typeof window.displayUserInfo === 'function') window.displayUserInfo();
        } else {
            showToast(`❌ ${updatedUser.message || 'Erreur'}`, 'error');
        }
    } catch (err) {
        showToast('❌ Erreur réseau', 'error');
    } finally {
        saveBtn.disabled = false;
    }
}


async function changePassword(e) {
    e.preventDefault();
    
    const oldPassword = document.getElementById('currentPassword').value;
    const newPassword = document.getElementById('newPassword').value;
    const confirmPassword = document.getElementById('confirmPassword').value;

    if (newPassword !== confirmPassword) {
        return showToast('❌ Les mots de passe ne correspondent pas', 'error');
    }

    try {
        const token = localStorage.getItem('access_token');
        const response = await fetch(`${API_URL}/users/${currentUser.id}/password`, {
            method: 'PATCH',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ oldPassword, newPassword })
        });

        if (response.ok) {
            showToast('✅ Mot de passe modifié !', 'success');
            e.target.reset();
        } else {
            const res = await response.json();
            showToast(`❌ ${res.message || 'Erreur'}`, 'error');
        }
    } catch (err) {
        showToast('❌ Erreur réseau', 'error');
    }
}


function setupEventListeners() {
    document.getElementById('profileForm')?.addEventListener('submit', saveProfile);
    document.getElementById('passwordForm')?.addEventListener('submit', changePassword);
    
   
    document.getElementById('themeSelect')?.addEventListener('change', (e) => {
        if (e.target.value === 'dark') {
            document.body.classList.add('dark-theme');
        } else {
            document.body.classList.remove('dark-theme');
        }
    });

   
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const tabId = btn.getAttribute('data-tab');
            switchTab(tabId, e);
        });
    });


    window.saveNotifications = saveNotifications;
    window.savePreferences = savePreferences;
    window.confirmDeleteAccount = confirmDeleteAccount;
    window.closeConfirmModal = closeConfirmModal;
}

function switchTab(tabId, event) {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
    
    event.currentTarget.classList.add('active');
    document.getElementById(`tab-${tabId}`)?.classList.add('active');
}


function showToast(message, type = 'info') {
    const colors = { success: '#10b981', error: '#ef4444', info: '#3b82f6' };
    const toast = document.createElement('div');
    toast.className = 'toast-notification';
    toast.style.cssText = `
        position: fixed; bottom: 20px; right: 20px; 
        background: ${colors[type]}; color: white; padding: 12px 24px; 
        border-radius: 8px; z-index: 9999; box-shadow: 0 4px 12px rgba(0,0,0,0.2);
        animation: slideIn 0.3s ease-out;
    `;
    toast.textContent = message;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 4000);
}

function saveNotifications() {
    const config = {
        emailNotif: document.getElementById('emailNotif')?.checked,
        pushNotif: document.getElementById('pushNotif')?.checked,
        leaveReminder: document.getElementById('leaveReminder')?.checked,
        birthdayNotif: document.getElementById('birthdayNotif')?.checked
    };
    localStorage.setItem('user_notif_prefs', JSON.stringify(config));
    showToast('🔔 Notifications mises à jour !', 'success');
}

function savePreferences() {
    const prefs = {
        theme: document.getElementById('themeSelect')?.value,
        language: document.getElementById('languageSelect')?.value,
        dateFormat: document.getElementById('dateFormatSelect')?.value
    };
    localStorage.setItem('user_ui_prefs', JSON.stringify(prefs));
    showToast('🎨 Préférences visuelles enregistrées !', 'success');
}

function confirmDeleteAccount() {
    const modal = document.getElementById('confirmModal');
    const btn = document.getElementById('confirmBtn');
    const msg = document.getElementById('confirmMessage');

    if (!modal || !btn || !msg) return;

    msg.textContent = "Cette action est irréversible. Supprimer définitivement votre compte ?";
    modal.style.display = 'flex';

    
    btn.onclick = async () => {
        await deleteAccount();
        closeConfirmModal();
    };
}

async function deleteAccount() {
    try {
        const token = localStorage.getItem('access_token');

        const response = await fetch(`${API_URL}/users/me`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });

        const result = await response.json();

        if (!response.ok) {
            showToast(`❌ ${result.message || 'Erreur suppression'}`, 'error');
            return;
        }

        showToast('🗑️ Compte supprimé avec succès', 'success');

       
        localStorage.clear();
        setTimeout(() => {
            window.location.href = 'login.html';
        }, 1200);

    } catch (error) {
        console.error("Erreur suppression compte:", error);
        showToast('❌ Erreur réseau', 'error');
    }
}

function closeConfirmModal() {
    const modal = document.getElementById('confirmModal');
    if (modal) modal.style.display = 'none';
}