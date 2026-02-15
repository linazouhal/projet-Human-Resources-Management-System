
document.addEventListener('DOMContentLoaded', function () {
    const form = document.getElementById('registerForm');
    const errorDiv = document.getElementById('errorAlert');
    const successDiv = document.getElementById('successAlert');
    const registerBtn = document.getElementById('registerBtn');

    
    const setupToggle = (btnId, inputId) => {
        const btn = document.getElementById(btnId);
        const input = document.getElementById(inputId);
        if (btn && input) {
            btn.addEventListener('click', () => {
                const isPass = input.type === 'password';
                input.type = isPass ? 'text' : 'password';
                btn.textContent = isPass ? '🙈' : '👁️';
            });
        }
    };
    setupToggle('btnPass', 'password');
    setupToggle('btnConfirm', 'confirmPassword');

    
    form.addEventListener('submit', async function (e) {
        e.preventDefault();

       
        errorDiv.style.display = 'none';
        successDiv.style.display = 'none';

        const password = document.getElementById('password').value;
        const confirmPassword = document.getElementById('confirmPassword').value;

       
        if (password !== confirmPassword) {
            showError("Les mots de passe ne correspondent pas.");
            return;
        }

        
        registerBtn.disabled = true;
        registerBtn.textContent = "Création en cours...";

        
        const userData = {
            firstName: document.getElementById('firstName').value.trim(),
            lastName: document.getElementById('lastName').value.trim(),
            email: document.getElementById('email').value.trim(),
            password: password,
            role: document.querySelector('input[name="role"]:checked').value
        };

        try {
           
            const response = await fetch(`${CONFIG.API_URL}/auth/register`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(userData)
            });

            const result = await response.json();

            if (response.ok) {
                successDiv.textContent = "Compte créé avec succès !";
                successDiv.style.display = 'block';
                form.reset();
            
                setTimeout(() => window.location.href = "login.html", 2000);
            } else {
                
                const errorMsg = Array.isArray(result.message) ? result.message[0] : result.message;
                console.error("Détails du refus NestJS :", result.message);
                showError(Array.isArray(result.message) ? result.message[0] : result.message);
            }
        } catch (error) {
           
            showError(CONFIG.ERRORS.NETWORK);
        } finally {
            registerBtn.disabled = false;
            registerBtn.textContent = "Créer mon compte";
        }
    });

    function showError(msg) {
        if (errorDiv) {
            errorDiv.textContent = msg;
            errorDiv.style.display = 'block';
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
    }
});