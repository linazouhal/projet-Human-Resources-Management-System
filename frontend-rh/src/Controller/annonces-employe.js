
const API_URL = window.CONFIG?.API_URL || 'http://localhost:3000';
let allAnnouncements = [];
let currentFilter = 'all';


document.addEventListener('DOMContentLoaded', () => {
    console.log('📢 Module Annonces Employé initialisé');
    
   
    const token = localStorage.getItem('access_token'); 
    const userStr = localStorage.getItem('user');

    console.log("🔍 Test d'authentification :");
    console.log("- Token présent :", token ? "OK" : "KO");
    console.log("- User présent :", userStr ? "OK" : "KO");

    if (!token || !userStr) {
        console.warn("Session invalide. Redirection...");
        setTimeout(() => {
            window.location.replace('login.html');
        }, 1500);
        return;
    }

    loadMyAnnouncements();
});


async function loadMyAnnouncements() {
    const token = localStorage.getItem('access_token');

    try {
        const response = await fetch(`${API_URL}/announcements/my`, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });

        if (response.ok) {
            allAnnouncements = await response.json();
            displayAnnouncements(allAnnouncements);
        } else {
            showMockData();
        }
    } catch (error) {
        showMockData();
    }
}


function displayAnnouncements(announcements) {
    const container = document.getElementById('announcementsList');
    if (!container) return;

    let filtered = currentFilter === 'all' 
        ? announcements 
        : announcements.filter(a => a.type === currentFilter);

    if (filtered.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <p><i data-lucide="inbox"></i> Aucune annonce disponible dans cette catégorie.</p>
            </div>`;
        lucide.createIcons();
        return;
    }

    const pinned = filtered.filter(a => a.isPinned);
    const normal = filtered.filter(a => !a.isPinned);

    const sortByDate = (a, b) => new Date(b.createdAt) - new Date(a.createdAt);
    pinned.sort(sortByDate);
    normal.sort(sortByDate);

    let html = '';

    if (pinned.length > 0) {
        html += `<div class="pinned-section">
                    <h4 class="section-label">
                        <i data-lucide="pin"></i> IMPORTANT
                    </h4>`;
        html += pinned.map(a => createAnnouncementCard(a)).join('');
        html += `</div>`;
    }

    if (normal.length > 0) {
        if (pinned.length > 0) {
            html += `<h4 class="section-label">
                        <i data-lucide="clock"></i> RÉCENTS
                     </h4>`;
        }
        html += normal.map(a => createAnnouncementCard(a)).join('');
    }

    container.innerHTML = html;
    lucide.createIcons();
}


function createAnnouncementCard(announcement) {
    const typeConfig = {
        'info':    { icon: 'info',    label: 'Info',           color: '#3b82f6' },
        'urgent':  { icon: 'alert-triangle', label: 'Urgent',  color: '#ef4444' },
        'warning': { icon: 'alert-circle',   label: 'Avertissement', color: '#f59e0b' },
        'success': { icon: 'check-circle',   label: 'Actualité', color: '#10b981' }
    };

    const config = typeConfig[announcement.type] || typeConfig['info'];
    const authorName = announcement.author 
        ? `${announcement.author.firstName} ${announcement.author.lastName}` 
        : 'Direction';
    
    const dateStr = new Date(announcement.createdAt).toLocaleDateString('fr-FR', {
        day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'
    });

    return `
        <div class="announcement-card ${announcement.type} ${announcement.isPinned ? 'pinned' : ''}">
            <div class="card-header">
                <span class="badge" style="background: ${config.color}20; color: ${config.color}">
                    <i data-lucide="${config.icon}"></i> ${config.label}
                </span>
                <span class="date">${dateStr}</span>
            </div>
            <h3 class="title">${announcement.title}</h3>
            <p class="content">${announcement.content}</p>
            <div class="footer">
                <span class="author">
                    <i data-lucide="user"></i> Responsable RH : ${authorName} 
                </span>
            </div>
        </div>
    `;
}


window.filterByType = function(type) {
    currentFilter = type;
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.type === type);
    });
    displayAnnouncements(allAnnouncements);
};


function showMockData() {
    allAnnouncements = [
        {
            id: 0,
            title: "Mode Démo : Serveur indisponible",
            content: "Le serveur NestJS n'a pas pu être contacté.",
            type: "warning",
            isPinned: true,
            createdAt: new Date().toISOString(),
            author: { firstName: "Système", lastName: "Debug" }
        }
    ];
    displayAnnouncements(allAnnouncements);
}
