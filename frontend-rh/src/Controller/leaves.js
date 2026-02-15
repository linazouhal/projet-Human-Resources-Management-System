
const API_BASE_URL = 'http://localhost:3000';
let allLeaves = [];
let currentLeaveId = null;


const token = localStorage.getItem('access_token');
const currentUser = JSON.parse(localStorage.getItem('user'));

if (!token || !currentUser || !['rh', 'admin'].includes(currentUser.role?.toLowerCase().trim())) {
    console.error('🚫 Accès non autorisé ou session expirée');
    window.location.href = 'login.html';
}


document.addEventListener('DOMContentLoaded', async () => {
    console.log('🚀 Système RH initialisé.');
    await refreshData();
    setupEventListeners();
});


async function refreshData() {
    showLoading(true);
    try {
        await Promise.all([loadStatistics(), loadLeaves()]);
    } catch (err) {
        console.error("Erreur lors de la mise à jour des données", err);
    } finally {
        showLoading(false);
    }
}


async function loadStatistics() {
    try {
        const response = await fetch(`${API_BASE_URL}/leaves/statistics`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        if (!response.ok) throw new Error('Stats indisponibles');
        const stats = await response.json();
        updateCount('pendingCount', stats.pending);
        updateCount('approvedCount', stats.approved);
        updateCount('rejectedCount', stats.rejected);
        updateCount('totalCount', stats.total);
    } catch (error) { console.error('❌ Erreur stats:', error); }
}


async function loadLeaves() {
    try {
        const response = await fetch(`${API_BASE_URL}/leaves`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        if (!response.ok) throw new Error('Erreur de récupération');
        allLeaves = await response.json();
        applyFilters(); 
    } catch (error) { alert("Erreur : " + error.message); }
}


function displayLeaves(leaves) {
    const tbody = document.getElementById('leavesTableBody');
    if (!tbody) return;

    if (leaves.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" class="empty-state" style="text-align:center; padding:20px;">📭 Aucun congé trouvé</td></tr>`;
        return;
    }

    tbody.innerHTML = leaves.map(leave => `
        <tr class="fade-in" onclick="viewDetails(${leave.id})" style="cursor: pointer;">
            <td>
                <div class="employee-cell">
                    <div class="employee-avatar">${getInitials(leave.user?.firstName, leave.user?.lastName)}</div>
                    <div class="employee-info">
                        <span class="employee-name">${leave.user?.firstName} ${leave.user?.lastName}</span>
                        <span class="employee-id">#${leave.user?.employeeNumber || '---'}</span>
                    </div>
                </div>
            </td>
            <td><span class="leave-type-badge type-${leave.type}">${getTypeLabel(leave.type)}</span></td>
            <td><div class="date-range">${formatDate(leave.startDate)} ➔ ${formatDate(leave.endDate)}</div></td>
            <td style="text-align: center;"><strong>${leave.workDays}</strong> j</td>
            <td>${formatDate(leave.createdAt)}</td>
            <td><span class="status-badge status-${leave.status.toLowerCase()}">${getStatusLabel(leave.status)}</span></td>
            <td><button class="btn-action">👁️ Voir</button></td>
        </tr>
    `).join('');
}


function viewDetails(leaveId) {
    const leave = allLeaves.find(l => l.id === leaveId);
    if (!leave) return;

    currentLeaveId = leaveId;
    const status = leave.status.toLowerCase();

    document.getElementById('detail-employee').textContent = `${leave.user.firstName} ${leave.user.lastName}`;
    document.getElementById('detail-type').textContent = getTypeLabel(leave.type);
    document.getElementById('detail-start').textContent = formatDate(leave.startDate);
    document.getElementById('detail-end').textContent = formatDate(leave.endDate);
    document.getElementById('detail-days').textContent = leave.workDays;
    document.getElementById('detail-reason').textContent = leave.reason || 'Aucun motif.';


    const actionSection = document.getElementById('actionSection');
    const responseSection = document.getElementById('responseSection');
    
    if (status === 'pending') {
        actionSection.style.display = 'block';
        responseSection.style.display = 'none';
    } else {
        actionSection.style.display = 'none';
        responseSection.style.display = 'block';
        document.getElementById('detail-response').textContent = leave.hrResponse || leave.response || 'Pas de commentaire.';
    }

    document.getElementById('detailsModal').classList.add('active');
}


async function processLeaveAction(action) {
    const hrComment = document.getElementById('hrResponse').value.trim();
    
    if (action === 'reject' && !hrComment) {
        alert('⚠️ Un motif est obligatoire pour un refus.');
        return;
    }

    if (!confirm(`Confirmer cette action : ${action.toUpperCase()} ?`)) return;

    try {
        const response = await fetch(`${API_BASE_URL}/leaves/${currentLeaveId}/${action}`, {
            method: 'PATCH',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
           
            body: JSON.stringify({ 
                response: hrComment || "Approuvé par RH",
                hrResponse: hrComment || "Approuvé par RH" 
            })
        });

        if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Erreur serveur');
    }

    
    localStorage.setItem('leave_status_changed', 'true');

    closeDetailsModal();
    await refreshData();
    } catch (error) {
        alert('❌ Erreur : ' + error.message);
    }
}


function applyFilters() {
    const statusF = document.getElementById('statusFilter')?.value;
    const searchF = document.getElementById('searchInput')?.value.toLowerCase();

    const filtered = allLeaves.filter(l => {
        const matchesStatus = !statusF || l.status.toLowerCase() === statusF.toLowerCase();
        const fullName = `${l.user.firstName} ${l.user.lastName}`.toLowerCase();
        const matchesSearch = !searchF || fullName.includes(searchF);
        return matchesStatus && matchesSearch;
    });
    displayLeaves(filtered);
}


function exportToExcel() {
    let csv = "\uFEFFEmployé,Type,Début,Fin,Jours,Statut\n";
    allLeaves.forEach(l => {
        csv += `${l.user.firstName} ${l.user.lastName},${getTypeLabel(l.type)},${formatDate(l.startDate)},${formatDate(l.endDate)},${l.workDays},${getStatusLabel(l.status)}\n`;
    });
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "export_conges.csv";
    link.click();
}


function getInitials(f, l) { return `${f?.[0] || ''}${l?.[0] || ''}`.toUpperCase(); }
function getTypeLabel(t) { 
    return { paid: 'Congé Payé', sick: 'Maladie', maternity: 'Maternité', unpaid: 'Sans Solde' }[t] || t; 
}
function getStatusLabel(s) { 
    return { pending: '⏳ En attente', approved: '✅ Approuvé', rejected: '❌ Refusé' }[s.toLowerCase()] || s; 
}
function formatDate(d) { return d ? new Date(d).toLocaleDateString('fr-FR') : '---'; }
function updateCount(id, val) { if (document.getElementById(id)) document.getElementById(id).textContent = val || 0; }

function showLoading(show) {
    const loader = document.getElementById('loader');
    if (loader) loader.style.display = show ? 'flex' : 'none';
}

function closeDetailsModal() {
    document.getElementById('detailsModal').classList.remove('active');
}

function setupEventListeners() {
    document.getElementById('searchInput')?.addEventListener('input', applyFilters);
    document.getElementById('statusFilter')?.addEventListener('change', applyFilters);
}

function approveLeave() { processLeaveAction('approve'); }
function rejectLeave() { processLeaveAction('reject'); }