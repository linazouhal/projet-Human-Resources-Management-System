
const API_URL = window.CONFIG?.API_URL || 'http://127.0.0.1:3000';
const token = localStorage.getItem('access_token');
const user = JSON.parse(localStorage.getItem('user') || '{}');
const currentUserId = user.id || user.employeeId;

if (!token || !currentUserId) {
    window.location.replace('login.html');
}

async function secureFetch(url, options = {}) {
    try {
        const response = await fetch(url, {
            ...options,
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`,
                ...(options.headers || {})
            }
        });

        if (response.status === 401) {
            localStorage.clear();
            window.location.replace('login.html');
            return null;
        }

        const text = await response.text();
        let data = text ? JSON.parse(text) : {};

        if (!response.ok) {
            throw new Error(data.message || `Erreur ${response.status}`);
        }
        return data;
    } catch (error) {
        console.error(`❌ API Error:`, error.message);
        throw error;
    }
}

async function pointer(type) {
    const btn = document.getElementById(type === 'entree' ? 'btnEntree' : 'btnSortie');
    if(btn) btn.disabled = true; 

    try {
        const endpoint = type === 'entree' ? 'check-in' : 'check-out';
        const result = await secureFetch(`${API_URL}/attendances/${endpoint}`, {
            method: 'POST',
            body: JSON.stringify({ userId: Number(currentUserId) })
        });

        if (result) {
            alert(`✅ Pointage ${type} enregistré !`);
            await refreshData();
        }
    } catch (error) {
        alert(`⚠️ ${error.message}`); 
        await refreshData(); 
    }
}

window.pointer = pointer;

async function refreshData() {
    const now = new Date();
   
    const today = now.toISOString().split('T')[0]; 
    
    const monthSelect = document.getElementById('calendarMonth');
    const selectedMonth = (monthSelect && monthSelect.value !== 'current') 
        ? parseInt(monthSelect.value) + 1 
        : now.getMonth() + 1;
    const year = now.getFullYear();

    try {
        console.log("🚀 Tentative de récupération des données pour l'utilisateur:", currentUserId);
        
        const [history, todayData, stats, calendar] = await Promise.all([
            secureFetch(`${API_URL}/attendances/employee/${currentUserId}`).catch(e => { console.warn("Erreur Histoire:", e); return null; }),
            secureFetch(`${API_URL}/attendances/employee/${currentUserId}/date/${today}`).catch(e => { console.warn("Erreur Today:", e); return null; }),
            secureFetch(`${API_URL}/attendances/employee/${currentUserId}/statistics`).catch(e => { console.warn("Erreur Stats:", e); return null; }),
            secureFetch(`${API_URL}/attendances/employee/${currentUserId}/calendar/${selectedMonth}/${year}`).catch(e => { console.warn("Erreur Calendrier:", e); return null; })
        ]);

        if (todayData !== undefined) renderToday(todayData);
        if (history) renderHistory(history);
        if (stats) renderStats(stats);
        if (calendar) renderCalendar(calendar);
        
    } catch (error) {
        console.error('💥 Erreur fatale dans refreshData :', error.message);
    }
}
function renderToday(data) {
    document.getElementById('heureEntree').textContent = formatTime(data?.checkInTime);
    document.getElementById('heureSortie').textContent = formatTime(data?.checkOutTime);
    
    const dureeEl = document.getElementById('dureeJour');
    dureeEl.textContent = (data?.checkInTime && data?.checkOutTime) 
        ? calculateDuration(data.checkInTime, data.checkOutTime) 
        : '--h--';

    const bE = document.getElementById('btnEntree');
    const bS = document.getElementById('btnSortie');
    

    if (bE) bE.disabled = !!data?.checkInTime;
    if (bS) bS.disabled = !data?.checkInTime || !!data?.checkOutTime;
}

function renderHistory(data) {
    const tbody = document.getElementById('historiqueBody');
    if (!tbody) return;
    if (!data.length) {
        tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;">Aucune donnée</td></tr>';
        return;
    }
    tbody.innerHTML = data.map(a => `
        <tr>
            <td><strong>${new Date(a.date).toLocaleDateString('fr-FR')}</strong></td>
            <td>${formatTime(a.checkInTime)}</td>
            <td>${formatTime(a.checkOutTime)}</td>
            <td>${a.checkOutTime ? calculateDuration(a.checkInTime, a.checkOutTime) : '--'}</td>
            <td>${getBadgeStatus(a.status)}</td>
        </tr>
    `).join('');
}
function renderStats(data) {
    if (!data) return;

   
    const elements = {
        'joursPresents': data.presentDays ?? 0,
        'retards': data.lateDays ?? 0,
        'joursAbsents': data.absentDays ?? 0,
        'tauxPresence': `${data.attendanceRate ?? 0}%`
    };

    for (const [id, value] of Object.entries(elements)) {
        const el = document.getElementById(id);
        if (el) {
            el.textContent = value;
           
            el.style.color = '#8B5CF6'; 
            setTimeout(() => { el.style.color = ''; }, 500);
        }
    }
}

function renderCalendar(data) {
    const grid = document.getElementById('calendarGrid');
    if (!grid) return;
    const headers = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
    let html = headers.map(d => `<div class="calendar-day header">${d}</div>`).join('');
    data.forEach(day => {
        const status = day.status?.toLowerCase() || 'absent';
        const isToday = day.date === new Date().toISOString().split('T')[0] ? 'today' : '';
        html += `<div class="calendar-day ${status} ${isToday}">${day.day}</div>`;
    });
    grid.innerHTML = html;
}

const formatTime = (t) => t ? t.substring(0, 5) : '--:--';

function calculateDuration(s, e) {
    const [h1, m1] = s.split(':').map(Number);
    const [h2, m2] = e.split(':').map(Number);
    let diff = (h2 * 60 + m2) - (h1 * 60 + m1);
    return diff <= 0 ? "0h00" : `${Math.floor(diff / 60)}h${(diff % 60).toString().padStart(2, '0')}`;
}

function getBadgeStatus(s) {
    const status = s?.toLowerCase();
    if (status === 'late' || status === 'retard') return '<span style="color:#f59e0b">● Retard</span>';
    if (status === 'present') return '<span style="color:#10b981">● Présent</span>';
    return '<span style="color:#ef4444">● Absent</span>';
}

document.addEventListener('DOMContentLoaded', () => {
    setInterval(() => {
        const el = document.getElementById('currentTime');
        if(el) el.textContent = new Date().toLocaleTimeString('fr-FR');
    }, 1000);
    
    const cal = document.getElementById('calendarMonth');
    if(cal) cal.addEventListener('change', refreshData);
    
    refreshData();
});