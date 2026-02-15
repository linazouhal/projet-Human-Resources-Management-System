
const currentApi = window.CONFIG?.API_URL || 'http://127.0.0.1:3000';
const token = localStorage.getItem('access_token');
const user = JSON.parse(localStorage.getItem('user') || '{}');


let currentPage = 1;
let currentSearch = '';
const limit = 10;
let editingEmployeeId = null;

document.addEventListener('DOMContentLoaded', () => {
    
    const role = (user.role || '').toLowerCase().trim();
    if (!token || !['admin', 'rh'].includes(role)) {
        window.location.replace('login.html');
        return;
    }

   
    initAvatar();
    loadEmployees();
    loadStatistics();
    loadDepartments();
    setupEventListeners();
});


function setupEventListeners() {
    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
        searchInput.oninput = (e) => {
            clearTimeout(this.delay);
            this.delay = setTimeout(() => {
                currentSearch = e.target.value.trim();
                currentPage = 1;
                loadEmployees();
            }, 500);
        };
    }

    const modal = document.getElementById('employeeModal');
    const addBtn = document.getElementById('addEmployeeBtn');
    if (addBtn) {
        addBtn.onclick = () => {
            editingEmployeeId = null;
            document.getElementById('modalTitle').textContent = "➕ Nouvel Employé";
            document.getElementById('employeeForm').reset();
            modal.style.display = "flex";
        };
    }

    document.querySelectorAll('.close-modal').forEach(btn => {
        btn.onclick = () => { modal.style.display = "none"; };
    });

    document.getElementById('employeeForm').onsubmit = (e) => {
        e.preventDefault();
        saveEmployee();
    };

    document.getElementById('prevPage').onclick = () => { if (currentPage > 1) { currentPage--; loadEmployees(); }};
    document.getElementById('nextPage').onclick = () => { currentPage++; loadEmployees(); };
}


async function saveEmployee() {
    const submitBtn = document.querySelector('#employeeForm button[type="submit"]');
    const deptIdRaw = document.getElementById('departmentId').value;
    
   
    const formData = {
        firstName: document.getElementById('firstName').value.trim(),
        lastName: document.getElementById('lastName').value.trim(),
        email: document.getElementById('email').value.trim(),
        position: document.getElementById('position').value.trim() || "Collaborateur",
        contractType: document.getElementById('contractType').value,
        departmentId: (deptIdRaw && deptIdRaw !== "") ? parseInt(deptIdRaw) : null
    };

    
    if (!editingEmployeeId) {
        formData.password = "Initial123!"; 
       
        formData.role = "employee"; 
        
       
    }

    try {
        submitBtn.disabled = true;
        const method = editingEmployeeId ? 'PATCH' : 'POST';
        const url = editingEmployeeId ? `${currentApi}/users/${editingEmployeeId}` : `${currentApi}/users`;

        const response = await fetch(url, {
            method: method,
            headers: { 
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}` 
            },
            body: JSON.stringify(formData)
        });

        const result = await response.json();

        if (response.ok) {
            document.getElementById('employeeModal').style.display = "none";
            loadEmployees();
            loadStatistics();
        } else {
           
            alert(`Erreur : ${Array.isArray(result.message) ? result.message.join(', ') : result.message}`);
        }
    } catch (err) {
        alert("❌ Erreur réseau.");
    } finally {
        submitBtn.disabled = false;
    }
}


window.deleteEmployee = async (id) => {
    if (id == user.id) {
        alert("🚨 Action interdite : Vous ne pouvez pas supprimer votre propre compte.");
        return;
    }

    if (!confirm("⚠️ Confirmer la suppression ?")) return;

    try {
        const response = await fetch(`${currentApi}/users/${id}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (response.ok) {
            loadEmployees();
            loadStatistics();
        } else {
            const errorData = await response.json();
            if (response.status === 403) {
                alert(`🚫 Accès Refusé : Seul un ADMIN peut supprimer un compte.`);
            } else {
                alert(`Erreur ${response.status} : ${errorData.message}`);
            }
        }
    } catch (e) {
        console.error("Erreur:", e);
    }
};


async function loadEmployees() {
    const tbody = document.getElementById('employeesTableBody');
    try {
        let url = `${currentApi}/users?page=${currentPage}&limit=${limit}`;
        if (currentSearch) url += `&search=${encodeURIComponent(currentSearch)}`;

        const res = await fetch(url, { headers: { 'Authorization': `Bearer ${token}` } });
        const data = await res.json();
        const list = data.items || [];

        tbody.innerHTML = list.length ? list.map(emp => `
            <tr>
                <td><strong>${emp.employeeNumber || 'EMP-'+emp.id}</strong></td>
                <td>${emp.firstName} ${emp.lastName}</td>
                <td>${emp.position || '-'}</td>
                <td><span class="badge-dept">${emp.department?.name || 'Général'}</span></td>
                <td>${emp.contractType || 'CDI'}</td>
                <td><span class="status-pill ${emp.isActive ? 'status-active' : 'status-inactive'}">${emp.isActive ? 'actif' : 'inactif'}</span></td>
                <td>
                    <div class="actions-cell">
                        <button onclick="editEmployee(${emp.id})" class="btn-icon">✏️</button>
                        <button onclick="deleteEmployee(${emp.id})" class="btn-icon delete">🗑️</button>
                    </div>
                </td>
            </tr>
        `).join('') : '<tr><td colspan="7" class="text-center">Aucun employé trouvé</td></tr>';

        updatePaginationUI(data);
    } catch (e) { console.error("Load Error:", e); }
}

window.editEmployee = async (id) => {
    editingEmployeeId = id;
    try {
        const res = await fetch(`${currentApi}/users/${id}`, { headers: { 'Authorization': `Bearer ${token}` } });
        const emp = await res.json();
        
        document.getElementById('firstName').value = emp.firstName;
        document.getElementById('lastName').value = emp.lastName;
        document.getElementById('email').value = emp.email;
        document.getElementById('position').value = emp.position || "";
        document.getElementById('contractType').value = emp.contractType || "CDI";
        document.getElementById('departmentId').value = emp.department?.id || "";
        
        document.getElementById('modalTitle').textContent = "✏️ Modifier l'employé";
        document.getElementById('employeeModal').style.display = "flex";
    } catch (e) { alert("Erreur de récupération"); }
};

async function loadDepartments() {
    const select = document.getElementById('departmentId');
    if (!select) return;
    try {
        const res = await fetch(`${currentApi}/departments`, { headers: { 'Authorization': `Bearer ${token}` } });
        const depts = await res.json();
        select.innerHTML = '<option value="">-- Choisir un département --</option>' + 
                         depts.map(d => `<option value="${d.id}">${d.name}</option>`).join('');
    } catch (e) {}
}

async function loadStatistics() {
    try {
        const [resUser, resDept] = await Promise.all([
            fetch(`${currentApi}/users/statistics`, { headers: { 'Authorization': `Bearer ${token}` } }),
            fetch(`${currentApi}/departments`, { headers: { 'Authorization': `Bearer ${token}` } })
        ]);

        if (resUser.ok) {
            const stats = await resUser.json();
            document.getElementById('totalEmployees').textContent = stats.total || 0;
            document.getElementById('activeEmployees').textContent = stats.active || 0;
        }
        if (resDept.ok) {
            const depts = await resDept.json();
            document.getElementById('totalDepartments').textContent = depts.length || 0;
        }
    } catch (e) {}
}

function initAvatar() {
    const avatar = document.querySelector('.user-avatar');
    if (avatar && user.firstName) {
        avatar.textContent = (user.firstName[0] + (user.lastName ? user.lastName[0] : '')).toUpperCase();
    }
}

function updatePaginationUI(data) {
    const lastPage = data.lastPage || 1;
    const pageInfo = document.getElementById('pageInfo');
    if (pageInfo) pageInfo.textContent = `Page ${currentPage} sur ${lastPage}`;
    document.getElementById('prevPage').disabled = (currentPage <= 1);
    document.getElementById('nextPage').disabled = (currentPage >= lastPage);
}

window.logout = () => { 
    localStorage.clear(); 
    window.location.replace('login.html'); 
};