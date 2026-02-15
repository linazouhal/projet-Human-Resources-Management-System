
if (typeof API_URL === 'undefined') {
    window.API_URL = window.CONFIG?.API_URL || 'http://localhost:3000';
}

let currentUser = null;
let allPayslips = [];
let allEmployees = [];
let currentPayslipId = null;


const getAuthToken = () => localStorage.getItem('access_token');
const getCurrentUser = () => JSON.parse(localStorage.getItem('user') || '{}');


document.addEventListener('DOMContentLoaded', async () => {
    console.log('💰 Module Bulletins RH initialisé');
    
    currentUser = getCurrentUser();
    const token = getAuthToken();
    
    if (!currentUser || !token) {
        window.location.href = 'login.html';
        return;
    }

    const role = currentUser.role?.toLowerCase();
    if (role !== 'admin' && role !== 'rh') {
        window.location.href = 'dashboard-employe.html';
        return;
    }

    setCurrentPeriod();
    await loadEmployees();
    await loadPayslips();
    loadStats();
});


async function loadEmployees() {
    try {
        const token = getAuthToken();
        const response = await fetch(`${API_URL}/users?limit=1000`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (response.ok) {
            const data = await response.json();
            allEmployees = data.items || data;
            populateEmployeeSelect();
        }
    } catch (error) {
        console.error('❌ Erreur chargement employés:', error);
        showToast("Impossible de charger les employés (vérifiez le backend)", "error");
    }
}

async function loadPayslips() {
    try {
        const token = getAuthToken();
        const response = await fetch(`${API_URL}/payslips`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (response.ok) {
            allPayslips = await response.json();
            displayPayslips(allPayslips);
            loadStats();
        }
    } catch (error) {
        console.error('❌ Erreur chargement bulletins:', error);
    }
}

function populateEmployeeSelect() {
    const select = document.getElementById('employeeSelect');
    if (!select) return;

    select.innerHTML = '<option value="">-- Choisir un employé --</option>';
    allEmployees
        .filter(emp => emp.role === 'employee' || emp.role === 'rh')
        .forEach(emp => {
            const option = document.createElement('option');
            option.value = emp.id;
            option.textContent = `${emp.firstName} ${emp.lastName} - ${emp.position || 'N/A'}`;
            option.dataset.salary = emp.salary || 0;
            option.dataset.position = emp.position || 'N/A';
            option.dataset.department = emp.department?.name || 'N/A';
            select.appendChild(option);
        });
}

function loadEmployeeData() {
    const select = document.getElementById('employeeSelect');
    const selectedOption = select.options[select.selectedIndex];
    
    if (!selectedOption || !selectedOption.value) {
        if(document.getElementById('employeeInfo')) document.getElementById('employeeInfo').style.display = 'none';
        return;
    }

    const salary = parseFloat(selectedOption.dataset.salary) || 0;
    if(document.getElementById('empPosition')) document.getElementById('empPosition').textContent = selectedOption.dataset.position;
    if(document.getElementById('empDepartment')) document.getElementById('empDepartment').textContent = selectedOption.dataset.department;
    if(document.getElementById('empBaseSalary')) document.getElementById('empBaseSalary').textContent = salary.toFixed(2);
    if(document.getElementById('employeeInfo')) document.getElementById('employeeInfo').style.display = 'block';

    if(document.getElementById('baseSalary')) document.getElementById('baseSalary').value = salary.toFixed(2);
    calculateNet();
}

function calculateNet() {
    const getVal = (id) => parseFloat(document.getElementById(id)?.value) || 0;
    
    const gross = getVal('baseSalary') + getVal('overtime') + getVal('bonuses') + getVal('allowances');
    const deductions = getVal('cnss') + getVal('amo') + getVal('ir') + getVal('otherDeductions');
    const net = gross - deductions;

    if(document.getElementById('grossSalary')) document.getElementById('grossSalary').textContent = gross.toFixed(2) + ' DH';
    if(document.getElementById('totalDeductions')) document.getElementById('totalDeductions').textContent = deductions.toFixed(2) + ' DH';
    if(document.getElementById('netSalary')) document.getElementById('netSalary').textContent = net.toFixed(2) + ' DH';
}

function setCurrentPeriod() {
    const now = new Date();
    const month = (now.getMonth() + 1).toString().padStart(2, '0');
    const year = now.getFullYear();

    ['payslipMonth', 'monthFilter'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.value = parseInt(month);
    });
    ['payslipYear', 'yearFilter'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.value = year;
    });
}


async function generatePayslip(e) {
    if (e) e.preventDefault();
    
    const empSelect = document.getElementById('employeeSelect');
    if (!empSelect.value) return showToast("Veuillez choisir un employé", "warning");

    const data = {
        userId: parseInt(empSelect.value),
        month: parseInt(document.getElementById('payslipMonth').value),
        year: parseInt(document.getElementById('payslipYear').value),
        period: `${document.getElementById('payslipYear').value}-${document.getElementById('payslipMonth').value.padStart(2, '0')}`,
        grossSalary: parseFloat(document.getElementById('baseSalary').value) || 0,
        netSalary: parseFloat((document.getElementById('netSalary')?.textContent || "0").replace(' DH', '')) || 0,
        status: 'pending'
    };

    try {
        const response = await fetch(`${API_URL}/payslips`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${getAuthToken()}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(data)
        });

        if (response.ok) {
            showToast('✅ Bulletin généré avec succès', 'success');
            closeGenerateModal();
            loadPayslips();
        } else {
            const err = await response.json();
            showToast(`❌ Erreur: ${err.message}`, 'error');
        }
    } catch (error) {
        showToast('❌ Erreur de connexion au serveur', 'error');
    }
}

async function viewPayslip(id) {
    currentPayslipId = id;
    const payslip = allPayslips.find(p => p.id === id);
    if (!payslip) return showToast('Bulletin introuvable', 'error');

    const modal = document.getElementById('detailsModal');
    if (modal) {
        const content = document.getElementById('detailsContent');
        if (content) content.innerHTML = `<div class="p-4"><pre class="bg-light p-3">${JSON.stringify(payslip, null, 2)}</pre></div>`;
        modal.classList.add('active');
        modal.style.display = 'block';
    } else {
        alert(`Bulletin : ${getMonthName(payslip.month)} ${payslip.year}\nNet : ${formatCurrency(payslip.netSalary)}`);
    }
}

async function deletePayslip(id) {
    if (!confirm('Voulez-vous vraiment supprimer ce bulletin ?')) return;
    try {
        const response = await fetch(`${API_URL}/payslips/${id}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${getAuthToken()}` }
        });
        if (response.ok) {
            showToast('✅ Bulletin supprimé', 'success');
            loadPayslips();
        }
    } catch (error) {
        showToast('❌ Erreur suppression', 'error');
    }
}


function displayPayslips(payslips) {
    const tbody = document.getElementById('payslipsTableBody');
    if (!tbody) return;

    tbody.innerHTML = payslips.map(p => {
        const emp = p.user || {};
        const name = `${emp.firstName || 'Employé'} ${emp.lastName || ''}`;

        const gross = parseFloat(p.grossSalary) || 0;
        const net = parseFloat(p.netSalary) || 0;
        const deductions = gross - net; 

        return `
            <tr>
                <td>
                    <div class="employee-cell">
                        <div class="employee-avatar">${name.charAt(0)}</div>
                        <div>
                            <div class="employee-name">${name}</div>
                            <div class="employee-position">${emp.position || 'N/A'}</div>
                        </div>
                    </div>
                </td>

                <td>${p.period}</td>

                <td class="amount">
                    ${formatCurrency(gross)}
                </td>

                <td class="amount">
                    ${formatCurrency(deductions)}
                </td>

                <td class="amount strong">
                    ${formatCurrency(net)}
                </td>

               

                <td>
                    <div class="action-buttons">
                        <button class="btn-icon" onclick="viewPayslip(${p.id})">👁️</button>
                        <button class="btn-icon danger" onclick="deletePayslip(${p.id})">🗑️</button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');
}

function loadStats() {
    const total = allPayslips.length;
    const totalAmount = allPayslips.reduce((sum, p) => sum + (parseFloat(p.netSalary) || 0), 0);
    if(document.getElementById('totalPayslips')) document.getElementById('totalPayslips').textContent = total;
    if(document.getElementById('totalSalary')) document.getElementById('totalSalary').textContent = formatCurrency(totalAmount);
}

function getMonthName(m) {
    return ['', 'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'][parseInt(m)] || '';
}

function getStatusLabel(s) {
    const map = { 'pending': 'En attente', 'sent': 'Envoyé', 'paid': 'Payé' };
    return map[s] || s;
}

function formatCurrency(amt) {
    return new Intl.NumberFormat('fr-MA', { style: 'currency', currency: 'MAD' }).format(amt || 0);
}

function showToast(message, type = 'info') {
    const colors = { success: '#10b981', error: '#ef4444', warning: '#f59e0b', info: '#3b82f6' };
    const toast = document.createElement('div');
    toast.style.cssText = `position:fixed;bottom:20px;right:20px;background:${colors[type]};color:white;padding:1rem;border-radius:8px;z-index:10000;font-weight:600;box-shadow:0 4px 12px rgba(0,0,0,0.15);`;
    toast.textContent = message;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
}



window.openGenerateModal = function() {
    const modal = document.getElementById('generateModal');
    if (modal) {
        modal.classList.add('active');
        modal.style.display = 'block';
    }
};

window.closeGenerateModal = function() {
    const modal = document.getElementById('generateModal');
    if (modal) {
        modal.classList.remove('active');
        modal.style.display = 'none';
    }
};

window.closeDetailsModal = function() {
    const modal = document.getElementById('detailsModal');
    if (modal) {
        modal.classList.remove('active');
        modal.style.display = 'none';
    }
};

window.loadEmployeeData = loadEmployeeData;
window.calculateNet = calculateNet;
window.generatePayslip = generatePayslip;
window.deletePayslip = deletePayslip;
window.viewPayslip = viewPayslip;

window.downloadPayslipPDF = (id) => {
    console.log("📥 PDF demandé pour l'id:", id || currentPayslipId);
    showToast("Génération du PDF en cours...", "info");
};

console.log('🚀 Module Bulletins RH : Toutes les fonctions sont liées et prêtes.');