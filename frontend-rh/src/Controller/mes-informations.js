
document.addEventListener('DOMContentLoaded', async () => {
    const token = localStorage.getItem('access_token');
    if (!token) {
        window.location.href = 'login.html';
        return;
    }
    await loadEmployeeInfo();
});


async function loadEmployeeInfo() {
    try {
        const token = localStorage.getItem('access_token');
        const user = JSON.parse(localStorage.getItem('user') || '{}');
        const userId = user.id;

        if (!userId) throw new Error('Utilisateur non identifié');

        const response = await fetch(`${API_URL}/users/${userId}`, { 
            headers: { 
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) throw new Error('Session expirée ou erreur serveur');

        currentEmployee = await response.json();
        renderUI(currentEmployee);

    } catch (error) {
        console.error('🚨 Erreur:', error);
        showToast('Impossible de charger vos informations.', 'error');
    }
}


function renderUI(emp) {
    const navName = document.getElementById('nav-name');
    if (navName) navName.textContent = `${emp.firstName} ${emp.lastName}`;

    const fields = {
        'firstName': emp.firstName,
        'lastName': emp.lastName,
        'email': emp.email,
        'phone': emp.phoneNumber, 
        'address': emp.address,
        'city': emp.city,
        'postalCode': emp.postalCode,
        'birthDate': formatDate(emp.birthDate),
        'matricule': emp.employeeNumber || `EMP-${emp.id}`,
        'position': emp.position,
        'department': emp?.department?.name || 'Non assigné',
        'contractType': emp.contractType || 'CDI',
        'hireDate': formatDate(emp.hireDate),
        'bankName': emp.bankName,
        'iban': formatIBAN(emp.iban),
        'bic': emp.bic
    };

    Object.entries(fields).forEach(([id, value]) => {
        const element = document.getElementById(id);
        if (element) element.textContent = value || '--';
    });

    if (emp.hireDate) calculateSeniority(emp.hireDate);
}


async function saveChanges(type) {
    const saveBtn = document.getElementById('saveBtn');
    const token = localStorage.getItem('access_token');
    const originalText = saveBtn.innerHTML;
    
    saveBtn.disabled = true;
    saveBtn.innerHTML = '⏳ Enregistrement...';

    let payload = {};
    
   
    if (type === 'personal') {
        payload = {
            email: document.getElementById('edit-email').value.trim(),
            phoneNumber: document.getElementById('edit-phone').value.trim(), 
            address: document.getElementById('edit-address').value.trim()
        };
    } else if (type === 'bank') {
        payload = {
            bankName: document.getElementById('edit-bankName').value.trim(),
            iban: document.getElementById('edit-iban').value.trim().replace(/\s/g, ''), 
            bic: document.getElementById('edit-bic').value.trim().toUpperCase()
        };
    }

    try {
        const response = await fetch(`${API_URL}/users/${currentEmployee.id}/profile`, {
            method: 'PATCH',
            headers: { 
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(payload)
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.message || 'Erreur lors de la mise à jour');
        }

        const updatedUser = await response.json();

        const localUser = JSON.parse(localStorage.getItem('user') || '{}');
        localStorage.setItem('user', JSON.stringify({ ...localUser, ...updatedUser }));

        showToast('✅ Modification réussie !', 'success');
        
        closeEditModal();
       
        setTimeout(() => window.location.reload(), 800); 

    } catch (error) {
        console.error('Erreur API:', error);
        alert(`❌ Erreur : ${Array.isArray(error.message) ? error.message.join(', ') : error.message}`);
    } finally {
        saveBtn.disabled = false;
        saveBtn.innerHTML = originalText;
    }
}


function openEditModal(type) {
    const modal = document.getElementById('editModal');
    const fieldsContainer = document.getElementById('formFields');
    const title = document.getElementById('modalTitle');
    
    if (type === 'personal') {
        title.textContent = '✏️ Informations Personnelles';
        fieldsContainer.innerHTML = `
            <div class="form-group">
                <label>Email professionnel</label>
                <input type="email" id="edit-email" class="form-control" value="${currentEmployee.email || ''}" required>
            </div>
            <div class="form-group">
                <label>Téléphone</label>
                <input type="text" id="edit-phone" class="form-control" value="${currentEmployee.phoneNumber || ''}">
            </div>
            <div class="form-group">
                <label>Adresse complète</label>
                <input type="text" id="edit-address" class="form-control" value="${currentEmployee.address || ''}">
            </div>`;
    } else {
        title.textContent = '✏️ Coordonnées Bancaires';
        fieldsContainer.innerHTML = `
            <div class="form-group">
                <label>Nom de la banque</label>
                <input type="text" id="edit-bankName" class="form-control" value="${currentEmployee.bankName || ''}">
            </div>
            <div class="form-group">
                <label>IBAN</label>
                <input type="text" id="edit-iban" class="form-control" value="${currentEmployee.iban || ''}">
            </div>
            <div class="form-group">
                <label>BIC / SWIFT</label>
                <input type="text" id="edit-bic" class="form-control" value="${currentEmployee.bic || ''}">
            </div>`;
    }
    
    modal.classList.add('active');
    document.getElementById('editForm').onsubmit = (e) => {
        e.preventDefault();
        saveChanges(type);
    };
}


function closeEditModal() {
    document.getElementById('editModal').classList.remove('active');
}

function formatDate(date) {
    if (!date) return '--';
    return new Date(date).toLocaleDateString('fr-FR');
}

function formatIBAN(iban) {
    if (!iban) return '--';
    return iban.replace(/\s+/g, '').replace(/(.{4})/g, '$1 ').trim();
}

function calculateSeniority(date) {
    const hire = new Date(date);
    const diff = new Date() - hire;
    const years = Math.floor(diff / (1000 * 60 * 60 * 24 * 365.25));
    const months = Math.floor((diff % (1000 * 60 * 60 * 24 * 365.25)) / (1000 * 60 * 60 * 24 * 30.44));
    
    const el = document.getElementById('seniority');
    if (el) el.textContent = `${years} an(s) et ${months} mois`;
}

function showToast(message, type) {
   
    console.log(`Toast [${type}]: ${message}`);
}


async function downloadDoc(type) {
    const token = localStorage.getItem('access_token');
    if (!currentEmployee || !token) {
        alert("Session expirée.");
        return;
    }

    try {
        const response = await fetch(`${API_URL}/users/${currentEmployee.id}/download/${type}`, {
            method: 'GET',
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (!response.ok) throw new Error('Document non disponible');

        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${type}_${currentEmployee.lastName}.pdf`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
    } catch (error) {
        alert("Erreur : " + error.message);
    }
}

window.downloadDoc = downloadDoc;
window.openEditModal = openEditModal;
window.closeEditModal = closeEditModal;