
let BASE_URL_API = "";
if (window.CONFIG && window.CONFIG.API_URL) {
    BASE_URL_API = window.CONFIG.API_URL;
} else if (typeof API_URL !== 'undefined') {
    BASE_URL_API = API_URL;
} else {
    BASE_URL_API = 'http://127.0.0.1:3000'; 
}
BASE_URL_API = BASE_URL_API.replace(/\/$/, "");

(function() {
    const token = localStorage.getItem('access_token');
    const currentUser = JSON.parse(localStorage.getItem('user') || '{}');

    let allAnnouncements = [];
    let allDepartments = [];
    let allUsers = [];
    let currentAnnouncementId = null;

   
    document.addEventListener('DOMContentLoaded', async () => {
        if (!token || !['admin', 'rh'].includes(currentUser.role?.toLowerCase())) {
            window.location.replace('login.html');
            return;
        }
        await initPage();
        setupEventListeners();
    });

    async function initPage() {
        showLoader(true);
        await Promise.allSettled([
            loadAnnouncements(),
            loadDepartments(),
            loadUsers(),
            loadStats()
        ]);
        showLoader(false);
    }

    async function loadAnnouncements() {
        try {
            const response = await fetch(`${BASE_URL_API}/announcements`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (response.ok) {
                allAnnouncements = await response.json();
                displayAnnouncements(allAnnouncements);
            }
        } catch (e) { console.error("Erreur chargement:", e); }
    }

    async function loadDepartments() {
        const select = document.getElementById('announcementDepartment');
        if (!select) return;
        try {
            const response = await fetch(`${BASE_URL_API}/departments`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (response.ok) {
                allDepartments = await response.json();
                select.innerHTML = '<option value="">-- Choisir un département --</option>' + 
                    allDepartments.map(d => `<option value="${d.id}">${d.name}</option>`).join('');
            }
        } catch (e) { console.warn("Départements non chargés"); }
    }

    async function loadUsers() {
        const listContainer = document.getElementById('usersCheckboxList');
        if (!listContainer) return;
        try {
            const response = await fetch(`${BASE_URL_API}/users?limit=100`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (response.ok) {
                const result = await response.json();
                allUsers = Array.isArray(result) ? result : (result.data || []);
                listContainer.innerHTML = allUsers.map(u => `
                    <label class="checkbox-item">
                        <input type="checkbox" name="specificUsers" value="${u.id}">
                        <span>${u.firstName} ${u.lastName}</span>
                    </label>
                `).join('');
            }
        } catch (e) { console.error("Utilisateurs non chargés", e); }
    }

    async function loadStats() {
        try {
            const response = await fetch(`${BASE_URL_API}/announcements/statistics`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (response.ok) {
                const stats = await response.json();
                updateStatElement('totalAnnouncements', stats.total);
                updateStatElement('activeAnnouncements', stats.active);
                updateStatElement('pinnedAnnouncements', stats.pinned);
                updateStatElement('archivedAnnouncements', stats.archived);
            }
        } catch (e) { updateStatElement('totalAnnouncements', allAnnouncements.length); }
    }

   
    function displayAnnouncements(announcements) {
        const container = document.getElementById('announcementsContainer');
        if (!container) return;
        
        if (announcements.length === 0) {
            container.innerHTML = '<div class="empty-state">📭 Aucune annonce trouvée.</div>';
            return;
        }

        const sorted = [...announcements].sort((a, b) => 
            (b.isPinned - a.isPinned) || new Date(b.createdAt) - new Date(a.createdAt)
        );

        container.innerHTML = sorted.map(a => `
            <div class="announcement-card ${a.type} ${!a.isActive ? 'archived' : ''}">
                <div class="announcement-header">
                    <span class="type-badge">${a.type.toUpperCase()}</span>
                    <div class="announcement-actions">
                        <button class="btn-icon" onclick="togglePin(${a.id})">📍</button>
                        <button class="btn-icon" onclick="editAnnouncement(${a.id})">✏️</button>
                        <button class="btn-icon danger" onclick="deleteAnnouncement(${a.id})">🗑️</button>
                    </div>
                </div>
                <div class="announcement-body">
                    <h3>${a.title}</h3>
                    <p>${a.content}</p>
                </div>
            </div>
        `).join('');
    }

    

    window.filterAnnouncements = function() {
        const searchTerm = document.getElementById('searchInput')?.value.toLowerCase() || "";
        const typeValue = document.getElementById('typeFilter')?.value || "";
        const targetValue = document.getElementById('targetFilter')?.value || "";
        const statusValue = document.getElementById('statusFilter')?.value || "";

        const filtered = allAnnouncements.filter(a => {
            const matchSearch = a.title.toLowerCase().includes(searchTerm) || a.content.toLowerCase().includes(searchTerm);
            const matchType = typeValue === "" || a.type === typeValue;
            const matchTarget = targetValue === "" || a.targetAudience === targetValue;
            const matchStatus = statusValue === "" || 
                               (statusValue === "active" && a.isActive) || 
                               (statusValue === "archived" && !a.isActive) ||
                               (statusValue === "pinned" && a.isPinned);
            return matchSearch && matchType && matchTarget && matchStatus;
        });
        displayAnnouncements(filtered);
    };

    window.saveAnnouncement = async function(e) {
        if (e) e.preventDefault();
        const selectedUsers = Array.from(document.querySelectorAll('input[name="specificUsers"]:checked')).map(cb => parseInt(cb.value));
        const data = {
            title: document.getElementById('announcementTitle').value,
            content: document.getElementById('announcementContent').value,
            type: document.getElementById('announcementType').value,
            targetAudience: document.getElementById('announcementTarget').value,
            isPinned: document.getElementById('announcementPinned').checked,
            departmentId: parseInt(document.getElementById('announcementDepartment').value) || null,
            specificUserIds: selectedUsers.length > 0 ? selectedUsers : null,
            isActive: true
        };

        const method = currentAnnouncementId ? 'PATCH' : 'POST';
        const url = currentAnnouncementId ? `${BASE_URL_API}/announcements/${currentAnnouncementId}` : `${BASE_URL_API}/announcements`;

        try {
            const response = await fetch(url, {
                method,
                headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });
            if (response.ok) { closeAnnouncementModal(); await initPage(); }
        } catch (e) { alert("Erreur sauvegarde."); }
    };

    window.editAnnouncement = function(id) {
        const ann = allAnnouncements.find(a => a.id === id);
        if (!ann) return;
        currentAnnouncementId = id;
        document.getElementById('announcementTitle').value = ann.title;
        document.getElementById('announcementContent').value = ann.content;
        document.getElementById('announcementType').value = ann.type;
        document.getElementById('announcementTarget').value = ann.targetAudience;
        document.getElementById('announcementPinned').checked = ann.isPinned;
        window.handleTargetChange();
        window.openCreateModal(true);
    };

    window.deleteAnnouncement = async function(id) {
        if (!confirm("Supprimer cette annonce ?")) return;
        await fetch(`${BASE_URL_API}/announcements/${id}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${token}` }
        });
        await initPage();
    };

    window.togglePin = async function(id) {
        await fetch(`${BASE_URL_API}/announcements/${id}/pin`, {
            method: 'PATCH',
            headers: { 'Authorization': `Bearer ${token}` }
        });
        await loadAnnouncements();
    };

    window.handleTargetChange = function() {
        const val = document.getElementById('announcementTarget').value;
        document.getElementById('departmentGroup').style.display = (val === 'department') ? 'block' : 'none';
        document.getElementById('specificUsersGroup').style.display = (val === 'specific') ? 'block' : 'none';
    };

    window.openCreateModal = function(isEdit = false) {
        if (!isEdit) {
            currentAnnouncementId = null;
            document.getElementById('announcementForm').reset();
            document.getElementById('modalTitle').textContent = "➕ Nouvelle annonce";
        } else {
            document.getElementById('modalTitle').textContent = "✏️ Modifier l'annonce";
        }
        const modal = document.getElementById('announcementModal');
        modal.style.display = 'flex';
        modal.classList.add('active');
    };

    window.closeAnnouncementModal = function() {
        const modal = document.getElementById('announcementModal');
        modal.style.display = 'none';
        modal.classList.remove('active');
    };

   
    function updateStatElement(id, val) {
        const el = document.getElementById(id);
        if (el) el.textContent = val !== undefined ? val : '--';
    }

    function showLoader(show) {
        const container = document.getElementById('announcementsContainer');
        if (show && container) container.innerHTML = '<div class="loading-spinner"></div>';
    }

    function setupEventListeners() {
        const form = document.getElementById('announcementForm');
        if (form) form.addEventListener('submit', window.saveAnnouncement);
    }
})();