// app.js COMPLETAMENTE ADAPTADO Y CORREGIDO PARA GEEKWAVE

// --- 1. CONFIGURACIÓN DE SUPABASE (REQUERIDO) ---
const SUPABASE_URL = 'https://kuvrszdgljonaxihmkzj.supabase.co'; 
const SUPABASE_ANON_KEY = 'sb_publishable_0dIRyTasJsycA3N6gx-VqQ_5Ua79uil'; 

const supabaseApp = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY); 

// --- 2. GESTIÓN DE LA UI (SPA) ---
const views = {
    login: document.getElementById('signin-card'),
    register: document.getElementById('signup-card'),
    checkEmail: document.getElementById('verify-card'),
    dashboard: document.getElementById('view-dashboard') 
};

const mainContainer = document.getElementById('main-container');

const signinForm = document.getElementById('signinForm');
const signupForm = document.getElementById('signupForm');
const verifyForm = document.getElementById('verifyForm');

const errorDisplay = document.getElementById('auth-error');

let currentRegisteringEmail = null;
let isVerifyingOTP = false; 

let isFromConfirmationLink = window.location.hash.includes('type=signup') || 
                              window.location.hash.includes('access_token=') || 
                              window.location.search.includes('code=');

// --- 3. FUNCIONES DE UTILIDAD (UI - SPA) ---
function showView(viewName) {
    Object.values(views).forEach(v => {
        if (v) v.classList.remove('active');
    });
    
    if (errorDisplay) errorDisplay.style.display = 'none';
    
    if (mainContainer) mainContainer.classList.remove('dashboard-mode');

    setTimeout(() => {
        if (views[viewName]) {
            views[viewName].classList.add('active');
            if (viewName === 'dashboard' && mainContainer) {
                mainContainer.classList.add('dashboard-mode');
            }
        }
    }, 100); 
}

function showError(message) {
    console.error("Auth Error:", message);
    if (errorDisplay) {
        errorDisplay.innerText = message;
        errorDisplay.style.display = 'block';
        if (mainContainer) mainContainer.scrollTop = 0;
    } else {
        alert(message);
    }
}

function handleVerificationSuccess() {
    currentRegisteringEmail = null;
    isVerifyingOTP = false; 
    
    //  CAMBIO APLICADO: Redirección directa al index de tu e-commerce
    window.location.href = 'index.html'; 
}

// --- 4. INICIALIZACIÓN Y NAVEGACIÓN SPA ---
const toSignupBtn = document.getElementById('to-signup');
const toSigninBtn = document.getElementById('to-signin');

if (toSignupBtn) {
    toSignupBtn.addEventListener('click', (e) => {
        e.preventDefault(); 
        showView('register');
    });
}

if (toSigninBtn) {
    toSigninBtn.addEventListener('click', (e) => {
        e.preventDefault(); 
        showView('login');
    });
}

window.addEventListener('DOMContentLoaded', async () => {
    
    supabaseApp.auth.onAuthStateChange(async (event, session) => {
        console.log("Supabase Auth Event:", event, "Session:", session);

        if (event === 'INITIAL_SESSION' && session === null) return; 

        if (event === 'SIGNED_IN' && session) { 
            const userDisplay = document.getElementById('user-display');
            if (userDisplay) userDisplay.innerText = session.user.email; 
            
            if (isFromConfirmationLink) { 
                isFromConfirmationLink = false; 
                handleVerificationSuccess(); 
                history.replaceState(null, null, window.location.pathname); 
            } else if (isVerifyingOTP) {
                return; 
            } else {
                handleVerificationSuccess(); 
            }
        } 
        
        if (event === 'SIGNED_OUT') {
            showView('login'); 
        }
    });

    try {
        const { data: { session } } = await supabaseApp.auth.getSession();
        if (!session) {
            if(window.location.hash.includes('error=') || window.location.search.includes('error=')) {
                showError("El enlace de confirmación ha expirado o es inválido.");
            }
            showView('login'); 
        }
    } catch (e) {
        console.error("Error al obtener sesión inicial:", e);
    }
});

// --- 5. LÓGICA DE FORMULARIOS (FLUJOS DE AUTH) ---

if (signupForm) {
    signupForm.addEventListener('submit', async (e) => {
        e.preventDefault(); 

        const formData = new FormData(signupForm);
        const username = formData.get('username') ? formData.get('username').trim().toLowerCase() : ''; 
        const email = formData.get('email') ? formData.get('email').trim() : ''; 
        const password = formData.get('password');

        if (!username || !email || !password) return showError("Rellena todos los campos."); 
        if (username.length < 3) return showError("El nombre de usuario debe tener al menos 3 caracteres.");

        const submitBtn = signupForm.querySelector('button[type="submit"]');
        const originalBtnText = submitBtn ? submitBtn.innerText : '';

        try {
            if (submitBtn) {
                submitBtn.disabled = true;
                submitBtn.innerHTML = '<div class="loader" style="width:15px; height:15px; border-width:2px; margin:0 auto;"></div>';
            }

            console.log("Intentando registrar a:", email, "con username:", username);

            //  1. REGISTRO OFICIAL DIRECTO
            const { data, error } = await supabaseApp.auth.signUp({ 
                email,
                password,
                options: {
                    data: {
                        username: username 
                    }
                }
            });

            if (error) throw error; 

            //  2. GESTIÓN DE RESPUESTA
            if (data.user && data.session === null) { 
                currentRegisteringEmail = email; 
                
                const sentEmailSpan = document.getElementById('sent-email-span');
                if (sentEmailSpan) sentEmailSpan.innerText = email; 

                if (verifyForm) {
                    const otpInput = verifyForm.querySelector('input[name="otp"]');
                    if (otpInput) otpInput.value = ''; 
                }

                // Cambia exitosamente a la vista del código
                showView('checkEmail'); 
                
            } else if (data.session) { 
                handleVerificationSuccess(); 
            }

        } catch (error) {
            showError("Error en registro: " + error.message); 
        } finally {
            if (submitBtn) {
                submitBtn.disabled = false;
                submitBtn.innerText = originalBtnText;
            }
        }
    });
}

if (verifyForm) {
    verifyForm.addEventListener('submit', async (e) => {
        e.preventDefault(); 

        const formData = new FormData(verifyForm);
        const code = formData.get('otp') ? formData.get('otp').trim() : '';
        const otpError = document.getElementById('otp-error'); 

        if (!currentRegisteringEmail) return showError("Fallo en el flujo: email no encontrado en memoria.");
        
        if (!code || code.length !== 6) {
            const msg = "Ingresa los 6 dígitos.";
            if (otpError) {
                otpError.innerText = msg;
                otpError.style.display = 'block';
            } else {
                showError(msg); 
            }
            return;
        }

        const btn = verifyForm.querySelector('button[type="submit"]');
        const originalBtnText = btn ? btn.innerText : '';

        try {
            if (btn) {
                btn.disabled = true;
                btn.innerHTML = '<div class="loader" style="width:15px; height:15px; border-width:2px; margin:0 auto;"></div> Verificando...';
            }

            isVerifyingOTP = true;

            const { data, error } = await supabaseApp.auth.verifyOtp({
                email: currentRegisteringEmail,
                token: code,
                type: 'signup'
            });

            if (error) throw error;

            handleVerificationSuccess();

        } catch (error) {
            isVerifyingOTP = false;
            const msg = "Código incorrecto: " + error.message;
            
            if (otpError) {
                otpError.innerText = msg;
                otpError.style.display = 'block';
            } else {
                showError(msg);
            }
            
        } finally {
            if (btn) {
                btn.disabled = false;
                btn.innerHTML = originalBtnText;
            }
        }
    });
}

if (signinForm) {
    signinForm.addEventListener('submit', async (e) => {
        e.preventDefault(); 

        const formData = new FormData(signinForm);
        const email = formData.get('email') ? formData.get('email').trim() : '';
        const password = formData.get('password');

        if (!email || !password) return showError("Rellena todos los campos.");

        const submitBtn = signinForm.querySelector('button[type="submit"]');
        const originalBtnText = submitBtn ? submitBtn.innerText : '';

        try {
            if (submitBtn) {
                submitBtn.disabled = true;
                submitBtn.innerHTML = '<div class="loader" style="width:15px; height:15px; border-width:2px; margin:0 auto;"></div> Entrando...';
            }

            const { error } = await supabaseApp.auth.signInWithPassword({ email, password });
            
            if (error) {
                if (error.message.includes("Invalid login credentials")) {
                    throw new Error("Correo o contraseña incorrectos. ¿Ya tienes cuenta?"); 
                }
                throw error;
            }

        } catch (error) {
            showError(error.message);
        } finally {
            if (submitBtn) {
                submitBtn.disabled = false;
                submitBtn.innerText = originalBtnText;
            }
        }
    });
}

const logoutBtn = document.getElementById('btn-logout');
if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
        await supabaseApp.auth.signOut();
    });
}