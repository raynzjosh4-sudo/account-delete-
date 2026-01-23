// --- CONFIGURATION ---

let sbClient;

// Initialize Supabase client (will be called after env.js loads)
function initSupabase() {
    // Check if CONFIG is defined
    if (typeof CONFIG === 'undefined') {
        console.warn("CONFIG not loaded yet, retrying...");
        setTimeout(initSupabase, 100);
        return;
    }
    
    const SUPABASE_URL = CONFIG.SUPABASE_URL;
    const SUPABASE_ANON_KEY = CONFIG.SUPABASE_KEY;
    sbClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    
    console.log("Supabase initialized successfully");
    
    // Check if user is logged in
    checkUser();
}

// Initialize when page loads
window.addEventListener('load', initSupabase);

// --- SLIDER ANIMATION ---
let currentFeature = 0;
const features = document.querySelectorAll('.feature-item');
if(features.length > 0) {
    setInterval(() => {
        features[currentFeature].classList.remove('active');
        currentFeature = (currentFeature + 1) % features.length;
        features[currentFeature].classList.add('active');
    }, 4500);
}

// ==========================================
// 1. AUTHENTICATION LOGIC
// ==========================================

// --- GOOGLE LOGIN ---
async function signInWithGoogle() {
    // Wait for sbClient to be initialized
    if (!sbClient) {
        alert("Please wait while the app is loading...");
        setTimeout(signInWithGoogle, 500);
        return;
    }
    
    const btn = document.getElementById('btn-google');
    if(btn) btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Connecting...';

    try {
        // Get the current domain dynamically
        const redirectUrl = window.location.origin + window.location.pathname.replace('login.html', '');
        
        const { error } = await sbClient.auth.signInWithOAuth({
            provider: 'google',
            options: {
                redirectTo: redirectUrl
            }
        });

        if (error) throw error;
    } catch (err) {
        console.error("Google Login Error:", err);
        if(btn) btn.innerHTML = '<img src="https://www.svgrepo.com/show/475656/google-color.svg" alt="Google" style="width: 20px; height: 20px;"> Google Login Failed';
        alert(err.message);
    }
}

// --- B. SEND MAGIC LINK (CLICKABLE EMAIL) ---
async function sendMagicLink() {
    // Wait for sbClient to be initialized
    if (!sbClient) {
        alert("Please wait while the app is loading...");
        setTimeout(sendMagicLink, 500);
        return;
    }
    
    const rawEmail = document.getElementById('email').value;
    const email = rawEmail ? rawEmail.trim().toLowerCase() : "";

    const btn = document.getElementById('btn-send-code');
    const errorDiv = document.getElementById('login-error');

    if(!email) {
        errorDiv.style.display = 'block';
        errorDiv.innerText = "Please enter your email address.";
        return;
    }

    btn.disabled = true;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Sending Link...';
    errorDiv.style.display = 'none';

    try {
        const { error } = await sbClient.auth.signInWithOtp({
            email: email,
            options: {
                emailRedirectTo: window.location.href
            }
        });

        if (error) throw error;

        // Success Message
        document.getElementById('login-sub').innerHTML =
            `<span style="color:#4ade80; font-weight:bold;">✔ Email Sent!</span><br>
             Please check your inbox (and spam) for the login link.<br>
             Clicking it will open this app automatically.`;

        btn.innerHTML = 'Link Sent ✔';
        document.getElementById('email').style.display = 'none';

    } catch (err) {
        console.error(err);
        btn.disabled = false;
        btn.innerHTML = 'Send Login Link <i class="fas fa-paper-plane"></i>';
        errorDiv.style.display = 'block';
        errorDiv.innerText = err.message;
    }
}

// --- C. CHECK IF USER IS LOGGED IN ---
async function checkUser() {
    try {
        const { data: { session } } = await sbClient.auth.getSession();

        if (session) {
            console.log("User already logged in:", session.user.email);
            // Redirect to dashboard
            window.location.href = 'dashboard.html';
        } else {
            console.log("No session found. User is on login page.");
        }
    } catch (error) {
        console.error("Error checking user session:", error);
        // Continue showing login page if there's an error
    }
}
