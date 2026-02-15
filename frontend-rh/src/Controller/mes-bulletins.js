
let allPayslips = [];

document.addEventListener('DOMContentLoaded', async () => {
    console.log('💰 Module bulletins de paie initialisé');

    
    const userRaw = localStorage.getItem('user');
    const token = localStorage.getItem('access_token');
    
    if (!userRaw || !token) {
        window.location.href = 'login.html';
        return;
    }

    let currentUser;
    try {
        currentUser = JSON.parse(userRaw);
    } catch (e) {
        console.error("Erreur de lecture de l'utilisateur");
        window.location.href = 'login.html';
        return;
    }

   
    const displayName = currentUser.username || currentUser.email || "Utilisateur";
    
    const navName = document.getElementById('nav-name');
    const navAvatar = document.getElementById('nav-avatar');

    if (navName) navName.textContent = displayName;
    if (navAvatar) {
        
        navAvatar.textContent = displayName.slice(0, 2).toUpperCase();
    }

   
    const userId = currentUser.id || currentUser.userId;
    await loadPayslips(userId, token);
});

async function loadPayslips(userId, token) {
    const container = document.getElementById('bulletinsContainer');
    
    try {
        const response = await fetch(`${API_URL}/payslips/employee/${userId}`, {
            headers: { 
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });

        if (response.ok) {
            allPayslips = await response.json();
            displayPayslips(allPayslips);
            updateGlobalStats(allPayslips);
        } else {
           
            renderEmptyState();
        }
    } catch (error) {
        console.error("Erreur API:", error);
        renderErrorState();
    }
}

function displayPayslips(payslips) {
    const container = document.getElementById('bulletinsContainer');
    if (!container) return;

    if (payslips.length === 0) {
        renderEmptyState();
        return;
    }

    container.innerHTML = payslips.map(p => `
        <div class="bulletin-card">
            <div class="bulletin-header">
                <div>
                    <div class="bulletin-period">${formatPeriod(p.period)}</div>
                    <div class="bulletin-ref">REF-${p.id.toString().padStart(5, '0')}</div>
                </div>
                <div class="status-badge" style="background: #ecfdf5; color: #10b981; padding: 4px 12px; border-radius: 20px; font-size: 0.75rem; font-weight: 600;">Validé</div>
            </div>
            
            <div class="bulletin-details">
                <div class="detail-row">
                    <span class="detail-label">Salaire Brut</span>
                    <span class="detail-value">${formatCurrency(p.grossSalary)}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Retenues</span>
                    <span class="detail-value" style="color: #ef4444;">- ${formatCurrency(p.grossSalary - p.netSalary)}</span>
                </div>
            </div>

            <div class="bulletin-total">
                <span class="total-label">NET À PAYER</span>
                <span class="total-amount">${formatCurrency(p.netSalary)}</span>
            </div>

            <div class="bulletin-actions">
                <button class="btn-view" onclick="viewDetails(${p.id})">👁️ Détails</button>
                <button class="btn-download" onclick="downloadPDF('${p.fileUrl}', ${p.id})">📥 PDF</button>
            </div>
        </div>
    `).join('');
}



function formatCurrency(num) {
    return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(num || 0);
}

function formatPeriod(periodStr) {
    if(!periodStr) return "Période inconnue";
    const date = new Date(periodStr + "-01");
    return date.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
}

function updateGlobalStats(payslips) {
    const totalNet = payslips.reduce((sum, p) => sum + p.netSalary, 0);
    const count = payslips.length;

    if(document.getElementById('annualNet')) document.getElementById('annualNet').textContent = formatCurrency(totalNet);
    if(document.getElementById('totalPayslips')) document.getElementById('totalPayslips').textContent = count;
}

function renderEmptyState() {
    const container = document.getElementById('bulletinsContainer');
    container.innerHTML = `
        <div class="empty-state" style="grid-column: 1/-1; text-align: center; padding: 3rem;">
            <div style="font-size: 3rem; margin-bottom: 1rem;">📂</div>
            <h3>Aucun bulletin disponible</h3>
            <p>Le service RH n'a pas encore publié de bulletins pour votre compte.</p>
        </div>`;
}

function renderErrorState() {
    const container = document.getElementById('bulletinsContainer');
    container.innerHTML = `<p style="text-align:center; grid-column:1/-1; color:#ef4444;">Impossible de charger les bulletins. Vérifiez votre connexion au serveur.</p>`;
}


function viewDetails(id) {
    const p = allPayslips.find(x => x.id === id);
    if (!p) return;

    const modal = document.getElementById('bulletinModal');
    const details = document.getElementById('bulletinDetails');
    
    details.innerHTML = `
        <div class="bulletin-detail-header">
            <h3>Période de ${formatPeriod(p.period)}</h3>
        </div>
        <div class="detail-section">
            <div class="detail-row"><span>Salaire Brut</span> <strong>${formatCurrency(p.grossSalary)}</strong></div>
            <div class="detail-row"><span>Total Cotisations</span> <span style="color:red;">- ${formatCurrency(p.grossSalary - p.netSalary)}</span></div>
            <hr style="margin: 15px 0; border: none; border-top: 1px solid #eee;">
            <div class="detail-row" style="font-size: 1.2rem;">
                <span>Net Versé</span> <strong style="color: #10b981;">${formatCurrency(p.netSalary)}</strong>
            </div>
        </div>
    `;
    modal.classList.add('active');
}

function closeModal() {
    document.getElementById('bulletinModal').classList.remove('active');
}

function downloadPDF(fileUrl, id) {
    if (fileUrl && fileUrl !== 'null') {
        window.open(fileUrl, '_blank');
    } else {
        alert("Le fichier PDF n'est pas encore disponible pour ce bulletin.");
    }
}