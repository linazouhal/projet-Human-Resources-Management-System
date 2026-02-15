
document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.getElementById('loginForm');
    if (!loginForm) return;

    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const errorAlert = document.getElementById('errorAlert');
        const successAlert = document.getElementById('successAlert');
        const submitBtn = loginForm.querySelector('button[type="submit"]');

      
        if (errorAlert) errorAlert.style.display = 'none';
        if (successAlert) successAlert.style.display = 'none';

        try {
           
            submitBtn.disabled = true;
            submitBtn.innerHTML = '<span class="spinner">⏳</span> Connexion en cours...';

            const email = document.getElementById('email')?.value.trim();
            const password = document.getElementById('password')?.value;

            
            const API_URL = window.CONFIG?.API_URL || 'http://127.0.0.1:3000';

            const response = await fetch(`${API_URL}/auth/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            });

            const data = await response.json();

            if (response.ok && (data.access_token || data.token)) {
                
                localStorage.clear();

                
                const token = data.access_token || data.token;
                const user = data.user;
               
                const userId = user.id || user.employeeId;

                localStorage.setItem('access_token', token);
                localStorage.setItem('user', JSON.stringify(user));
                localStorage.setItem('employeeId', userId); 
                localStorage.setItem('is_logged_in', 'true');

              
                const role = (user.role || 'employee')
                    .toLowerCase()
                    .trim()
                    .normalize("NFD")
                    .replace(/[\u0300-\u036f]/g, "");

                showAlert('success', '✅ Connexion réussie ! Préparation de votre espace...');

                let destination = 'dashboard-employe.html';
                if (role === 'admin' || role === 'rh') {
                    destination = 'dashboard-rh.html';
                }

               
                setTimeout(() => {
                    window.location.replace(destination);
                }, 800);

            } else {
               
                const errorMsg = Array.isArray(data.message) ? data.message[0] : (data.message || 'Identifiants incorrects');
                throw new Error(errorMsg);
            }

        } catch (error) {
            console.error("❌ Erreur Login :", error);
            showAlert('error', error.message || 'Impossible de contacter le serveur.');
            
           
            submitBtn.disabled = false;
            submitBtn.textContent = "Se connecter";
        }
    });
});


function showAlert(type, message) {
    const id = type === 'error' ? 'errorAlert' : 'successAlert';
    const div = document.getElementById(id);
    if (div) {
        div.textContent = message;
        div.style.display = 'block';
        if (type === 'error') div.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } else {
        alert(message);
    }
}