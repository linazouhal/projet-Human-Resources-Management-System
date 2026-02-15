
async function loadDashboard() {
    const userRaw = localStorage.getItem('user');
    const token = localStorage.getItem('access_token');
    
    if (!userRaw || !token) {
        window.location.replace('login.html');
        return;
    }

    const userData = JSON.parse(userRaw);
    const empId = userData.id || userData._id;

   
    document.getElementById('val-leaves').textContent = '...';

    try {
        const API_URL = window.CONFIG?.API_URL || 'http://127.0.0.1:3000';
        
        
        const [userRes, statsRes] = await Promise.all([
            fetch(`${API_URL}/users/${empId}`, {
                headers: { 
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            }),
            fetch(`${API_URL}/leaves/employee/${empId}/stats`, {
                headers: { 
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            })
        ]);

        if (userRes.ok && statsRes.ok) {
            const freshData = await userRes.json();
            const leaveStats = await statsRes.json();
            
            console.log("Données user:", freshData);
            console.log("Stats congés:", leaveStats);
            
           
            renderUI(freshData, leaveStats);
            localStorage.setItem('user', JSON.stringify(freshData));
        }
    } catch (error) {
        console.warn("Erreur de chargement:", error);
       
        renderUI(userData);
    }
}

function renderUI(user, leaveStats = null) {
    const firstName = user.firstName || "Utilisateur";
    const lastName = user.lastName || "";

  
    const totalHours = user.attendances ? user.attendances.length * 8 : 0;
    const pendingRequests = user.leaves ? user.leaves.filter(l => l.status === 'pending').length : 0;
    const presenceRate = user.attendances ? Math.min(100, (user.attendances.length / 20) * 100).toFixed(0) : 0;

    
    const soldeRestant = leaveStats ? leaveStats.remainingDays : (user.leaveBalance ?? 25);

    const mapping = {
        'user-greeting': `Bonjour ${firstName} ! 👋`,
        'nav-name': `${firstName} ${lastName}`,
        'nav-avatar': firstName.charAt(0).toUpperCase(),
        'nav-role': user.role || 'Employé',

        
        'val-leaves': soldeRestant, 
        'val-hours': `${totalHours}h`,
        'val-pending': pendingRequests,
        'val-rate': `${presenceRate}%`
    };

    Object.entries(mapping).forEach(([id, value]) => {
        const element = document.getElementById(id);
        if (element) {
            element.innerText = value;
        }
    });

   
    if (user.leaves || user.attendances) {
        const activities = generateActivities(user);
        renderActivityFeed(activities);
    }
}


function generateActivities(user) {
    let activities = [];
    
  
    if (user.leaves) {
        user.leaves.slice(-3).forEach(l => {
            activities.push({
                message: `Demande de congé ${l.type || ''}`,
                date: new Date(l.createdAt || Date.now()).toLocaleDateString(),
                icon: l.status === 'approved' ? '✅' : '⏳'
            });
        });
    }
    return activities;
}

function renderActivityFeed(activities) {
    const feed = document.getElementById('activity-feed');
    if (!feed || activities.length === 0) return;

    feed.innerHTML = activities.map(act => `
        <div class="activity-item">
            <div class="activity-icon">${act.icon}</div>
            <div class="activity-content">
                <p class="activity-text">${act.message}</p>
                <small class="activity-date">${act.date}</small>
            </div>
        </div>
    `).join('');
}


document.addEventListener('DOMContentLoaded', loadDashboard);

setInterval(() => {
    if (localStorage.getItem('leave_status_changed') === 'true') {
        console.log('🔄 Rafraîchissement détecté après approbation de congé');
        localStorage.removeItem('leave_status_changed');
        loadDashboard();
    }
}, 10000); 