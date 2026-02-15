
const API_URL = window.CONFIG?.API_URL || 'http://127.0.0.1:3000';
let currentEmployeeId = null; 

document.addEventListener('DOMContentLoaded', async () => {
   
    const userRaw = localStorage.getItem('user');
    const token = localStorage.getItem('access_token');

    if (!userRaw || !token) {
        window.location.href = 'login.html';
        return;
    }

    let userId;
    try {
        const parsed = JSON.parse(userRaw);
        userId = parsed.id || parsed.userId;
    } catch (e) {
        userId = userRaw; 
    }

 
    try {
        
        const response = await fetch(`${API_URL}/employees/user/${userId}`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (!response.ok) {
            throw new Error(`Profil introuvable (Status: ${response.status})`);
        }
        
        const emp = await response.json();
        currentEmployeeId = emp.id;

        
        const fields = ['phone', 'email', 'address', 'city', 'postalCode'];
        fields.forEach(field => {
            const el = document.getElementById(field);
            if (el) el.value = emp[field] || '';
        });

        console.log("✅ Données employées chargées pour l'ID:", currentEmployeeId);

    } catch (err) {
        console.error("❌ Erreur de chargement:", err);
        alert("Impossible de charger vos données. Assurez-vous que votre profil employé est bien configuré.");
    }
});

document.getElementById('updateProfileForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();

    if (!currentEmployeeId) {
        alert("Erreur : ID employé manquant. Veuillez rafraîchir la page.");
        return;
    }

    const submitBtn = e.target.querySelector('button[type="submit"]');
    const token = localStorage.getItem('access_token');

    const updateDto = {
        phone: document.getElementById('phone').value.trim(),
        email: document.getElementById('email').value.trim(),
        address: document.getElementById('address').value.trim(),
        city: document.getElementById('city').value.trim(),
        postalCode: document.getElementById('postalCode').value.trim()
    };

    try {
        if (submitBtn) submitBtn.disabled = true;

       
        const response = await fetch(`${API_URL}/employees/${currentEmployeeId}/profile`, {
            method: 'PATCH',
            headers: { 
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}` 
            },
            body: JSON.stringify(updateDto)
        });

        if (response.ok) {
            alert("✅ Profil mis à jour avec succès !");
          
            window.location.href = 'mes-informations.html';
        } else {
            const errorData = await response.json();
            alert("❌ Erreur : " + (errorData.message || "Échec de la mise à jour"));
        }
    } catch (err) {
        console.error("❌ Erreur réseau:", err);
        alert("Erreur réseau : le serveur est peut-être injoignable.");
    } finally {
        if (submitBtn) submitBtn.disabled = false;
    }
});