document.addEventListener('DOMContentLoaded', () => {

    const loginBtn = document.getElementById("Loginbtn");
    const signinBtn = document.getElementById("Signinbtn");

    
    if (loginBtn) {
        loginBtn.addEventListener('click', () => {
           
            loginBtn.disabled = true;
            loginBtn.textContent = "Chargement..."; 
            
           
            setTimeout(() => {
              
                window.location.href = "../View/login.html"; 
            }, 400);
        });
    }

    
    if (signinBtn) {
        signinBtn.addEventListener('click', () => {
            signinBtn.disabled = true;
            signinBtn.textContent = "Préparation..."; 
            
            setTimeout(() => {
                window.location.href = "../View/inscription.html"; 
               
            }, 400);
        });
    }
});