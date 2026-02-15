
const currentApiRH = window.CONFIG?.API_URL || 'http://127.0.0.1:3000';
const currentTokenRH = localStorage.getItem('access_token');


document.addEventListener('DOMContentLoaded', () => {
   
    if (!currentTokenRH) {
        window.location.replace('login.html');
        return;
    }

  
    const dateInput = document.getElementById('dateFilter');
    if (dateInput) {
        dateInput.value = new Date().toISOString().split('T')[0];
       
        dateInput.addEventListener('change', refreshRHData);
    }


    refreshRHData();
});


async function secureRHFetch(url) {
    try {
        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${currentTokenRH}`,
                'Content-Type': 'application/json'
            }
        });

        if (response.status === 401) {
            localStorage.clear();
            window.location.replace('login.html');
            return null;
        }

        if (!response.ok) throw new Error(`Erreur HTTP: ${response.status}`);
        return await response.json();
    } catch (error) {
        console.error(`🚨 Erreur API [${url}]:`, error.message);
        return null;
    }
}

async function refreshRHData() {
    const dateInput = document.getElementById('dateFilter');
    if (!dateInput) return;
    
    const selectedDate = dateInput.value;
   
    const tbody = document.getElementById('presenceTable');
    if (tbody) tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;">Chargement...</td></tr>';

    try {
        const [presenceList, stats] = await Promise.all([
            secureRHFetch(`${currentApiRH}/attendances/admin/all?date=${selectedDate}`),
            secureRHFetch(`${currentApiRH}/attendances/admin/stats-summary?date=${selectedDate}`)
        ]);

        if (stats) updateStatsCards(stats);
        if (presenceList) updateTable(presenceList);
    } catch (err) {
        console.error("Erreur lors du rafraîchissement des données RH", err);
    }
}

function updateStatsCards(stats) {
    const pCount = document.getElementById('presentCount');
    const lCount = document.getElementById('lateCount');
    const aCount = document.getElementById('absentCount');

    if (pCount) pCount.textContent = stats.present || 0;
    if (lCount) lCount.textContent = stats.late || 0;
    if (aCount) aCount.textContent = stats.absent || 0;
}

function updateTable(list) {
    const tbody = document.getElementById('presenceTable');
    if (!tbody) return;

    if (!list || list.length === 0) {
        tbody.innerHTML = `<tr><td colspan="5" style="text-align:center; padding: 20px;">Aucun pointage enregistré pour cette date.</td></tr>`;
        return;
    }

    tbody.innerHTML = list.map(row => {
        
        const empName = row.user ? 
            `${row.user.firstName} ${row.user.lastName}` : 
            (row.userId ? `Utilisateur ID: ${row.userId}` : 'Inconnu');
            
        const statusClass = (row.status || 'absent').toLowerCase();

        return `
            <tr>
                <td>
                    <div class="emp-info">
                        <strong>${empName}</strong>
                    </div>
                </td>
                <td>${formatDateFr(row.date)}</td>
                <td><span class="time-in">${formatTime(row.checkInTime)}</span></td>
                <td><span class="time-out">${formatTime(row.checkOutTime)}</span></td>
                <td>
                    <span class="p-badge badge-${statusClass}">
                        ${translateStatus(row.status)}
                    </span>
                </td>
            </tr>
        `;
    }).join('');
}


function formatTime(t) {
    return t ? t.substring(0, 5) : '--:--';
}

function formatDateFr(dateStr) {
    if (!dateStr) return '--';
    const d = new Date(dateStr);
    return d.toLocaleDateString('fr-FR');
}

function translateStatus(status) {
    const s = (status || '').toLowerCase();
    const map = {
        'present': 'Présent',
        'late': 'Retard',
        'absent': 'Absent'
    };
    return map[s] || status;
}