
const API_BASE_URL = window.CONFIG?.API_URL || 'http://localhost:3000';
const token = localStorage.getItem('access_token');
let allDepartments = [];
let currentDeptId = null;

const currentUser = JSON.parse(localStorage.getItem('user') || '{}');
if (!token || !currentUser || !['rh', 'admin'].includes(currentUser.role?.toLowerCase())) {
    console.error('🚫 Accès non autorisé');
    window.location.href = 'login.html';
}


document.addEventListener('DOMContentLoaded', async () => {
    console.log('🏢 Initialisation du module Départements...');
    await refreshData();
    setupEventListeners();
});


async function refreshData() {
    showLoader(true);
    await loadDepartments(); 
    await loadStatistics();
    showLoader(false);
}


async function loadStatistics() {
    try {
        const response = await fetch(`${API_BASE_URL}/departments/statistics`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (!response.ok) throw new Error('Route stats indisponible');

        const stats = await response.json();
        updateCount('totalCount', stats.total);
        updateCount('activeCount', stats.active || allDepartments.length);
        updateCount('topDeptName', stats.topDept || 'N/A');
        updateCount('avgEmployees', stats.averageEmployees || 0);

    } catch (error) {
        console.warn('📊 Stats API non trouvées. Utilisation du comptage local.');
        updateCount('totalCount', allDepartments.length);
        updateCount('activeCount', allDepartments.length);
        updateCount('topDeptName', 'Local Mode');
        updateCount('avgEmployees', '-');
    }
}


async function loadDepartments() {
    try {
        const response = await fetch(`${API_BASE_URL}/departments`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (!response.ok) throw new Error('Erreur lors de la récupération');

        allDepartments = await response.json();
        renderDepartments(allDepartments);
    } catch (error) {
        console.error('❌ Erreur:', error);
        const grid = document.getElementById('departmentsGrid');
        if (grid) grid.innerHTML = `<div class="error-state">Erreur de connexion au serveur.</div>`;
    }
}


function renderDepartments(departments) {
    const grid = document.getElementById('departmentsGrid');
    if (!grid) return;

    if (departments.length === 0) {
        grid.innerHTML = `<div class="empty-state">📭 Aucun département créé pour le moment.</div>`;
        return;
    }

    grid.innerHTML = departments.map(d => `
        <div class="dept-card" onclick="viewEmployees(${d.id})">
            <div class="dept-header">
                <span class="dept-icon">🏢</span>
                <div class="dept-actions">
                    <button class="btn-icon" onclick="event.stopPropagation(); editDept(${d.id})" title="Modifier">✏️</button>
                    <button class="btn-icon delete" onclick="event.stopPropagation(); deleteDept(${d.id})" title="Supprimer">🗑️</button>
                </div>
            </div>
            <div class="dept-body">
                <h3 class="dept-title">${d.name}</h3>
                <p class="dept-manager">👤 Manager: <strong>${d.managerName || d.manager || 'Non assigné'}</strong></p>
                <p class="dept-desc">${d.description || 'Pas de description.'}</p>
            </div>
            <div class="dept-footer">
                <span class="badge-count">👥 ${d.employeeCount || (d.employees ? d.employees.length : 0)} membres</span>
                <span class="btn-text">Détails →</span>
            </div>
        </div>
    `).join('');
}


async function handleFormSubmit(event) {
    if (event) event.preventDefault();
    
    const formData = {
        name: document.getElementById('deptName').value.trim(),
        managerName: document.getElementById('deptManager').value.trim(),
        description: document.getElementById('deptDescription').value.trim(),
        location: document.getElementById('deptLocation').value.trim()
    };

    try {
        const url = currentDeptId ? `${API_BASE_URL}/departments/${currentDeptId}` : `${API_BASE_URL}/departments`;
        const method = currentDeptId ? 'PATCH' : 'POST';

        const response = await fetch(url, {
            method: method,
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(formData)
        });

        if (!response.ok) {
            const errData = await response.json();
            throw new Error(errData.message || 'Échec de l\'enregistrement');
        }

        closeFormModal();
        await refreshData();
        
       
        localStorage.setItem('dashboard_needs_refresh', 'true');
        
    } catch (error) {
        alert('❌ Erreur : ' + error.message);
    }
}

window.editDept = (id) => {
    const dept = allDepartments.find(d => d.id === id);
    if (!dept) return;

    currentDeptId = id;
    document.getElementById('modalTitle').textContent = "✏️ Modifier le département";
    document.getElementById('deptName').value = dept.name;
    document.getElementById('deptManager').value = dept.managerName || dept.manager || '';
    document.getElementById('deptDescription').value = dept.description || '';
    document.getElementById('deptLocation').value = dept.location || '';
    
    openModal();
};


window.deleteDept = async (id) => {
    if (!confirm("Supprimer ce département ? Cette action peut échouer s'il contient encore des employés.")) return;

    try {
        const response = await fetch(`${API_BASE_URL}/departments/${id}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (!response.ok) {
            const err = await response.json();
            throw new Error(err.message || 'Erreur lors de la suppression');
        }

        await refreshData();
        
        
        localStorage.setItem('dashboard_needs_refresh', 'true');
        
    } catch (error) {
        alert('❌ ' + error.message);
    }
};


function openModal() {
    const modal = document.getElementById('formModal');
    if (modal) modal.style.display = 'flex';
}

function closeFormModal() {
    const modal = document.getElementById('formModal');
    const form = document.getElementById('departmentForm');
    if (modal) modal.style.display = 'none';
    if (form) form.reset();
    currentDeptId = null;
    document.getElementById('modalTitle').textContent = "➕ Nouveau Département";
}

window.viewEmployees = (id) => {
    const dept = allDepartments.find(d => d.id === id);
    if (!dept) return;

    const modal = document.getElementById('employeesModal');
    const title = document.getElementById('employeesModalTitle');
    const listContainer = document.getElementById('employeesList');

    title.textContent = `👥 Membres : ${dept.name}`;
    
    const employees = dept.employees || [];
    if (employees.length > 0) {
        listContainer.innerHTML = `
            <div class="mini-table-wrapper">
                <table class="mini-table">
                    <thead><tr><th>Nom</th><th>Poste</th></tr></thead>
                    <tbody>
                        ${employees.map(e => `<tr><td>${e.firstName} ${e.lastName}</td><td>${e.position || '-'}</td></tr>`).join('')}
                    </tbody>
                </table>
            </div>`;
    } else {
        listContainer.innerHTML = "<p>Aucun employé assigné.</p>";
    }

    if (modal) modal.style.display = 'flex';
};

window.closeEmployeesModal = () => {
    const modal = document.getElementById('employeesModal');
    if (modal) modal.style.display = 'none';
};

function setupEventListeners() {
    const form = document.getElementById('departmentForm');
    if (form) {
        form.onsubmit = async (e) => {
            e.preventDefault();
            await handleFormSubmit(e);
        };
    }
}


window.searchDepartments = () => {
    const term = document.getElementById('searchInput').value.toLowerCase();
    const filtered = allDepartments.filter(d => 
        d.name.toLowerCase().includes(term) || 
        (d.managerName && d.managerName.toLowerCase().includes(term))
    );
    renderDepartments(filtered);
};


window.openModal = openModal;
window.closeFormModal = closeFormModal;
window.saveDepartment = handleFormSubmit;

function updateCount(id, val) {
    const el = document.getElementById(id);
    if (el) el.textContent = val !== undefined ? val : 0;
}

function showLoader(show) {
    const grid = document.getElementById('departmentsGrid');
    if (show && grid) {
        grid.innerHTML = `<div class="loading-state"><div class="spinner"></div><p>Chargement...</p></div>`;
    }
}

window.logout = () => {
    localStorage.clear();
    window.location.href = 'login.html';
};