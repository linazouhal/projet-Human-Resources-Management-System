


 var API_URL_CONGES = window.CONFIG?.API_URL || API_URL || 'http://127.0.0.1:3000';
const token = localStorage.getItem('access_token');
const user = JSON.parse(localStorage.getItem('user') || 'null');
const currentUserId = user?.id || localStorage.getItem('employeeId');

document.addEventListener('DOMContentLoaded', async () => {
    if (!token || !currentUserId || currentUserId === 'undefined') {
        window.location.href = 'login.html';
        return;
    }

    setupUI();
    setupEventListeners();
    await refreshData();
});



async function refreshData() {
    const container = document.getElementById('congesContainer');
    if (!container) return;

    container.innerHTML = `
        <div class="loader-container">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="animation:spin .8s linear infinite">
                <line x1="12" y1="2" x2="12" y2="6"/><line x1="12" y1="18" x2="12" y2="22"/>
                <line x1="4.93" y1="4.93" x2="7.76" y2="7.76"/><line x1="16.24" y1="16.24" x2="19.07" y2="19.07"/>
                <line x1="2" y1="12" x2="6" y2="12"/><line x1="18" y1="12" x2="22" y2="12"/>
                <line x1="4.93" y1="19.07" x2="7.76" y2="16.24"/><line x1="16.24" y1="7.76" x2="19.07" y2="4.93"/>
            </svg>
            Chargement de vos demandes...
        </div>`;

    try {
        const headers = { 
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
        };
        
        const [leavesRes, statsRes] = await Promise.all([
            fetch(`${API_URL}/leaves/employee/${currentUserId}`, { headers }),
            fetch(`${API_URL}/leaves/employee/${currentUserId}/stats`, { headers })
        ]);

        if (!leavesRes.ok || !statsRes.ok) throw new Error("Erreur serveur");

        const leaves = await leavesRes.json();
        const stats = await statsRes.json();

        updateStatsUI(leaves, stats);
        displayLeavesList(leaves);

    } catch (error) {
        container.innerHTML = `
            <div class="error-msg">
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/>
                </svg>
                Impossible de charger les données.
            </div>`;
    }
}

function updateStatsUI(leaves, stats) {
    const pendingCount  = leaves.filter(l => l.status === 'pending').length;
    const rejectedCount = leaves.filter(l => l.status === 'rejected').length;

    const map = {
        'soldeRestant':     stats.remainingDays ?? 25,
        'congesApprouves':  stats.usedDays ?? 0,
        'congesEnAttente':  pendingCount,
        'congesRefuses':    rejectedCount
    };

    Object.entries(map).forEach(([id, val]) => {
        const el = document.getElementById(id);
        if (el) el.textContent = val;
    });
}

function displayLeavesList(leaves) {
    const container = document.getElementById('congesContainer');
    if (!leaves.length) {
        container.innerHTML = '<p class="empty-msg">Aucune demande enregistrée.</p>';
        return;
    }

   
    leaves.sort((a, b) => new Date(b.startDate) - new Date(a.startDate));

    container.innerHTML = leaves.map(l => `
        <div class="conge-item">
            <div class="conge-type ${l.type}">${getTypeLabel(l.type)}</div>
            <div class="conge-dates">
                <span>${formatDate(l.startDate)}</span>
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:middle;margin:0 4px">
                    <line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>
                </svg>
                <span>${formatDate(l.endDate)}</span>
            </div>
            <div class="conge-days"><strong>${l.workDays}j</strong></div>
            <div><span class="conge-status ${l.status}">${getStatusLabel(l.status)}</span></div>
            <div class="conge-actions">
                <button class="btn-action view" onclick="showReason('${(l.reason || 'Aucun motif').replace(/'/g, "\\'")}')" title="Voir le motif">
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>
                    </svg>
                </button>
            </div>
        </div>
    `).join('');
}



async function handleSubmit(e) {
    e.preventDefault();
    
    const workDays = parseInt(document.getElementById('workDays').value);
    if (workDays <= 0) {
        showAlert('warning', 'La période sélectionnée ne contient pas de jours ouvrés.');
        return;
    }

    const submitBtn = e.target.querySelector('.btn-submit');
    submitBtn.disabled = true;
    submitBtn.innerHTML = `
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="animation:spin .8s linear infinite">
            <line x1="12" y1="2" x2="12" y2="6"/><line x1="12" y1="18" x2="12" y2="22"/>
            <line x1="4.93" y1="4.93" x2="7.76" y2="7.76"/><line x1="16.24" y1="16.24" x2="19.07" y2="19.07"/>
            <line x1="2" y1="12" x2="6" y2="12"/><line x1="18" y1="12" x2="22" y2="12"/>
            <line x1="4.93" y1="19.07" x2="7.76" y2="16.24"/><line x1="16.24" y1="7.76" x2="19.07" y2="4.93"/>
        </svg>
        Envoi en cours...`;

    try {
        const payload = {
            userId: Number(currentUserId),
            type: document.getElementById('leaveType').value,
            startDate: document.getElementById('startDate').value,
            endDate: document.getElementById('endDate').value,
            workDays: workDays,
            reason: document.getElementById('reason').value
        };

        const res = await fetch(`${API_URL}/leaves`, {
            method: 'POST',
            headers: { 
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}` 
            },
            body: JSON.stringify(payload)
        });

        const result = await res.json();

        if (res.ok) {
            showAlert('success', 'Demande envoyée avec succès !');
            closeModal();
            e.target.reset();
            await refreshData();
        } else {
            showAlert('error', result.message || "Échec de l'envoi");
        }
    } catch (error) {
        showAlert('error', 'Erreur de connexion au serveur.');
    } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = 'Envoyer la demande';
    }
}



function calculateWorkDays() {
    const startVal = document.getElementById('startDate').value;
    const endVal   = document.getElementById('endDate').value;
    const display  = document.getElementById('workDays');

    if (!startVal || !endVal) return;

   
    const start = new Date(startVal + 'T12:00:00');
    const end   = new Date(endVal + 'T12:00:00');
    
    if (end < start) {
        if (display) display.value = 0;
        return;
    }

    let count = 0;
    let cur = new Date(start);

   
    while (cur <= end) {
        const day = cur.getDay();
        if (day !== 0 && day !== 6) {
            count++;
        }
        cur.setDate(cur.getDate() + 1);
    }
    
    if (display) display.value = count;
}
   
function setupEventListeners() {
    document.getElementById('startDate')?.addEventListener('change', calculateWorkDays);
    document.getElementById('endDate')?.addEventListener('change', calculateWorkDays);
    document.getElementById('newRequestForm')?.addEventListener('submit', handleSubmit);
}

function setupUI() {
    if (user) {
        const navName   = document.getElementById('nav-name');
        const navAvatar = document.getElementById('nav-avatar');
        if (navName)   navName.textContent   = `${user.firstName} ${user.lastName}`;
        if (navAvatar) navAvatar.textContent  = user.firstName.charAt(0) + user.lastName.charAt(0);
    }
}

const formatDate = (d) => new Date(d).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' });


const ICONS = {
    paid:      `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
    sick:      `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>`,
    maternity: `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>`,
    unpaid:    `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>`,
    pending:   `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`,
    approved:  `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`,
    rejected:  `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`,
    warning:   `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`
};

const getStatusLabel = (s) => ({
    pending:  `${ICONS.pending}  En attente`,
    approved: `${ICONS.approved} Validé`,
    rejected: `${ICONS.rejected} Refusé`
}[s] || s);

const getTypeLabel = (t) => ({
    paid:      `${ICONS.paid}      Payé`,
    sick:      `${ICONS.sick}      Maladie`,
    maternity: `${ICONS.maternity} Maternité`,
    unpaid:    `${ICONS.unpaid}    Sans solde`
}[t] || t);


(function injectAlertStyles() {
    if (document.getElementById('alert-styles')) return;
    const s = document.createElement('style');
    s.id = 'alert-styles';
    s.textContent = `
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes alertIn  { from { opacity:0; transform:translateY(-20px) scale(.95); } to { opacity:1; transform:translateY(0) scale(1); } }
        @keyframes alertOut { from { opacity:1; transform:translateY(0) scale(1); } to { opacity:0; transform:translateY(-10px) scale(.95); } }
        .custom-alert-overlay {
            position:fixed; inset:0;
            background:rgba(15,23,42,.6);
            backdrop-filter:blur(8px);
            z-index:99999;
            display:flex; align-items:center; justify-content:center;
        }
        .custom-alert-box {
            background:#fff;
            border-radius:16px;
            padding:2rem 2.5rem;
            max-width:420px; width:90%;
            box-shadow:0 20px 60px rgba(0,0,0,.2);
            display:flex; flex-direction:column; align-items:center; gap:1rem; text-align:center;
            animation:alertIn .35s cubic-bezier(.4,0,.2,1);
        }
        .custom-alert-icon {
            width:52px; height:52px; border-radius:50%;
            display:flex; align-items:center; justify-content:center;
        }
        .custom-alert-icon.success { background:linear-gradient(135deg,#10b981,#059669); color:#fff; }
        .custom-alert-icon.error   { background:linear-gradient(135deg,#ef4444,#dc2626); color:#fff; }
        .custom-alert-icon.warning { background:linear-gradient(135deg,#f59e0b,#d97706); color:#fff; }
        .custom-alert-msg { font-family:'Inter',sans-serif; font-size:.95rem; font-weight:600; color:#1e293b; line-height:1.5; }
        .custom-alert-btn {
            margin-top:.5rem; padding:.75rem 2rem;
            background:linear-gradient(135deg,#8B5CF6,#EC4899);
            color:#fff; border:none; border-radius:10px;
            font-weight:700; font-size:.9rem; cursor:pointer;
            font-family:'Inter',sans-serif;
            transition:all .3s ease;
        }
        .custom-alert-btn:hover { transform:translateY(-2px); box-shadow:0 8px 24px rgba(139,92,246,.4); }
    `;
    document.head.appendChild(s);
})();

const ALERT_ICONS = {
    success: `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`,
    error:   `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`,
    warning: `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`
};

function showAlert(type, message) {
    const overlay = document.createElement('div');
    overlay.className = 'custom-alert-overlay';
    overlay.innerHTML = `
        <div class="custom-alert-box">
            <div class="custom-alert-icon ${type}">${ALERT_ICONS[type]}</div>
            <p class="custom-alert-msg">${message}</p>
            <button class="custom-alert-btn" onclick="this.closest('.custom-alert-overlay').remove()">OK</button>
        </div>`;
    document.body.appendChild(overlay);
}




window.showReason = (msg) => {
    showAlert('info' in ALERT_ICONS ? 'info' : 'success', `Motif de la demande :\n\n${msg}`);
};


ALERT_ICONS.info = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>`;
(function patchAlertStyles() {
    const s = document.getElementById('alert-styles');
    if (s && !s.textContent.includes('.info')) {
        s.textContent += `.custom-alert-icon.info { background:linear-gradient(135deg,#3b82f6,#2563eb); color:#fff; }`;
    }
})();


window.openNewRequestModal = () => {
    const modal = document.getElementById('newRequestModal');
    if (modal) {
        modal.classList.add('active');
        document.getElementById('newRequestForm')?.reset();
        document.getElementById('workDays') ? document.getElementById('workDays').value = 0 : null;
    } else {
        console.error("Erreur : La modal 'newRequestModal' est introuvable dans le DOM.");
    }
};


window.closeModal = () => {
    const modal = document.getElementById('newRequestModal');
    if (modal) modal.classList.remove('active');
};

function updateBalance(requests, initialBalance = 25) {
    let totalTaken = 0;

    
    requests.forEach(request => {
        if (request.status === 'valid') {
            
            totalTaken += parseFloat(request.duration);
        }
    });

    
    const remainingBalance = initialBalance - totalTaken;

   
    document.getElementById('soldeRestant').textContent = remainingBalance;
    
    
    document.getElementById('congesApprouves').textContent = requests.filter(r => r.status === 'valid').length;
    document.getElementById('congesEnAttente').textContent = requests.filter(r => r.status === 'pending').length;
    document.getElementById('congesRefuses').textContent = requests.filter(r => r.status === 'rejected').length;
}


const demoRequests = [
    { type: 'paid', duration: 5, status: 'valid' },
    { type: 'paid', duration: 2, status: 'pending' },
    { type: 'paid', duration: 3, status: 'valid' }
];


updateBalance(demoRequests);