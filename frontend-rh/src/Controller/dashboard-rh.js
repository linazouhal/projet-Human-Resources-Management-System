
let growthChart = null;


const CURRENT_API_URL = window.CONFIG?.API_URL || 'http://127.0.0.1:3000';
const token = localStorage.getItem('access_token');
const user = JSON.parse(localStorage.getItem('user') || '{}');


(function applyPrefs() {
    const prefs = JSON.parse(localStorage.getItem('user_ui_prefs')) || { theme: 'light' };
    document.documentElement.classList.toggle('dark-theme', prefs.theme === 'dark');
})();


 document.addEventListener('DOMContentLoaded', async () => {
   
    const userRole = user.role?.toLowerCase().trim();
    if (!token || !['admin', 'rh'].includes(userRole)) {
        window.location.replace('login.html');
        return;
    }

    initLocalization();
    initUserAvatar();
    initSearchBar();
    
   
    const needsRefresh = localStorage.getItem('dashboard_needs_refresh') === 'true';
    if (needsRefresh) {
        localStorage.removeItem('dashboard_needs_refresh');
        console.log('🔄 Rafraîchissement forcé détecté - rechargement des stats...');
        await loadDashboardData('month'); 
        console.log('✅ Stats mises à jour après modification département');
    } else {
        loadDashboardData('month');
    }

  
    const observer = new MutationObserver(() => {
        if (growthChart) {
            const labels = growthChart.data.labels;
            const values = growthChart.data.datasets[0].data;
            updateGrowthChart(labels, values);
        }
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
});


async function loadDashboardData(period) {
    try {
        const response = await fetch(`${CURRENT_API_URL}/dashboard/stats?period=${period}`, {
            method: 'GET',
            headers: { 
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) throw new Error(`Erreur HTTP: ${response.status}`);

        const data = await response.json();
        
     
        updateElement('totalEmployees', data.totalEmployees);
        updateElement('totalDepts', data.totalDepts);
        updateElement('pendingLeaves', data.pendingLeaves);
        updateElement('openPositions', data.openPositions);

      
        const notifBadge = document.getElementById('notifBadge');
        if (notifBadge) {
            const count = data.notificationsCount || 0;
            notifBadge.textContent = count;
            notifBadge.style.display = count > 0 ? 'flex' : 'none';
        }

        
        const trendEl = document.getElementById('trendEmployees');
        if (trendEl && data.trend !== undefined) {
            const isPositive = data.trend >= 0;
            const label = period === 'day' ? 'jour' : (period === 'month' ? 'mois' : 'an');
            trendEl.textContent = `${isPositive ? '📈' : '📉'} ${isPositive ? '+' : ''}${data.trend}% ce ${label}`;
            trendEl.style.color = isPositive ? '#10B981' : '#EF4444';
        }

        if (data.chartLabels && data.chartValues) {
            updateGrowthChart(data.chartLabels, data.chartValues);
        }

    } catch (error) {
        console.error('❌ Erreur API:', error);
        showDemoData(period);
    }
}


function updateGrowthChart(labels, values) {
    const canvas = document.getElementById('growthChart');
    if (!canvas) return;
    
    const isDark = document.documentElement.classList.contains('dark-theme');
    const ctx = canvas.getContext('2d');

    if (growthChart) growthChart.destroy();

    growthChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: 'Effectif',
                data: values,
                borderColor: '#8B5CF6',
                backgroundColor: isDark ? 'rgba(139, 92, 246, 0.2)' : 'rgba(139, 92, 246, 0.1)',
                borderWidth: 3,
                fill: true,
                tension: 0.4,
                pointRadius: 4,
                pointHoverRadius: 6,
                pointBackgroundColor: '#8B5CF6'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { 
                legend: { display: false },
                tooltip: {
                    backgroundColor: isDark ? '#1e293b' : '#ffffff',
                    titleColor: isDark ? '#f8fafc' : '#1e293b',
                    bodyColor: isDark ? '#f8fafc' : '#1e293b',
                    borderColor: '#8B5CF6',
                    borderWidth: 1
                }
            },
            scales: {
                y: { 
                    beginAtZero: true,
                    grid: { color: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)' },
                    ticks: { color: isDark ? '#94a3b8' : '#64748b' }
                },
                x: { 
                    grid: { display: false },
                    ticks: { color: isDark ? '#94a3b8' : '#64748b' }
                }
            }
        }
    });
}

window.changePeriod = (event, period) => {
    document.querySelectorAll('.period-btn').forEach(btn => btn.classList.remove('active'));
    if (event && event.currentTarget) {
        event.currentTarget.classList.add('active');
    }
    loadDashboardData(period);
};

window.logout = function() {
    if (confirm('Voulez-vous vous déconnecter ?')) {
        localStorage.clear();
        window.location.replace('login.html');
    }
};


function updateElement(id, value) {
    const el = document.getElementById(id);
    if (el) el.textContent = value !== undefined ? value.toLocaleString('fr-FR') : '--';
}

function initLocalization() {
    const dateDisplay = document.getElementById('currentDateDisplay');
    if (dateDisplay) {
        const options = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' };
        dateDisplay.textContent = new Date().toLocaleDateString('fr-FR', options);
    }
}

function initUserAvatar() {
    const avatar = document.getElementById('nav-avatar');
    if (avatar && user.nom && user.prenom) {
        const initials = (user.prenom[0] + user.nom[0]).toUpperCase();
        avatar.textContent = initials;
    }
}

function initSearchBar() {
    const searchInput = document.querySelector('.search-box input');
    if (searchInput) {
        searchInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter' && searchInput.value.trim() !== '') {
              
                window.location.href = `employees.html?search=${encodeURIComponent(searchInput.value.trim())}`;
            }
        });
    }
}

function showDemoData(period) {
    const demo = {
        day: { labels: ['08:00', '12:00', '16:00', '20:00'], values: [5, 8, 7, 10] },
        month: { labels: ['Sem 1', 'Sem 2', 'Sem 3', 'Sem 4'], values: [10, 15, 12, 20] },
        year: { labels: ['Q1', 'Q2', 'Q3', 'Q4'], values: [40, 55, 70, 85] }
    };
    const d = demo[period] || demo.month;
    updateGrowthChart(d.labels, d.values);
}

console.log('✅ Dashboard RH prêt.');