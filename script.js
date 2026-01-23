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
    
    // Start auth state listener after initialization
    sbClient.auth.onAuthStateChange(async (event, session) => {
        if (session && event === 'SIGNED_IN') {
            console.log("User Logged In via Listener:", session.user.email);
            updateUI(session);
        }
    });
    
    // Run init check on page load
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

// --- A. GOOGLE LOGIN ---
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
        const { error } = await sbClient.auth.signInWithOAuth({
            provider: 'google',
            options: {
                redirectTo: window.location.href
            }
        });

        if (error) throw error;
    } catch (err) {
        console.error("Google Login Error:", err);
        if(btn) btn.innerHTML = '<i class="fab fa-google"></i> Google Login Failed';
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

// --- C. LOGOUT FUNCTION ---
async function handleLogout() {
    const btn = document.getElementById('btn-logout');
    if(btn) btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Signing Out...';

    // Sign out and Reload
    await sbClient.auth.signOut();
    window.location.reload();
}

// --- D. AUTH STATE LISTENER ---
// (Moved to initSupabase function to ensure sbClient is initialized first)

// --- E. INIT CHECK (FORCE CHECK ON LOAD) ---
// Runs when page loads to check if user is ALREADY logged in
async function checkUser() {
    const { data: { session } } = await sbClient.auth.getSession();

    if (session) {
        console.log("Session found on reload:", session.user.email);
        updateUI(session);
    } else {
         console.log("No session found. Waiting for login.");
    }
}

// Helper to switch screens
async function updateUI(session) {
    const loginView = document.getElementById('view-login');
    if(loginView) loginView.style.display = 'none';

    const dashView = document.getElementById('view-dashboard');
    if(dashView) dashView.classList.remove('hidden');

    await loadUserData(session.user.id, session.user.email);
    await loadUserListings(session.user.id);
}

// ==========================================
// 2. DATA LOADING LOGIC
// ==========================================

async function loadUserData(userId, userEmail) {
    const nameEl = document.getElementById('user-name');
    const emailEl = document.getElementById('user-email');
    const avatarEl = document.getElementById('user-avatar');

    // 1. INSTANT UPDATE (Visual feedback before DB load)
    if(emailEl) emailEl.innerText = userEmail;
    if(nameEl) nameEl.innerText = "Nexus User";
    if(avatarEl) avatarEl.src = `https://ui-avatars.com/api/?name=User&background=8b5cf6&color=fff&size=200`;

    try {
        // 2. FETCH PROFILE
        const { data: profile } = await sbClient.from('nexususers').select('*').eq('id', userId).maybeSingle();

        if (profile) {
            if(nameEl) nameEl.innerText = profile.name || "Nexus User";
            if(avatarEl) {
                if (profile.avatar_url && profile.avatar_url.length > 5) {
                    avatarEl.src = profile.avatar_url;
                } else {
                    avatarEl.src = `https://ui-avatars.com/api/?name=${profile.name}&background=8b5cf6&color=fff&size=200`;
                }
            }
        }

        // 3. FETCH BUSINESS PROFILE
        const { data: biz } = await sbClient.from('business_profiles').select('*').eq('user_id', userId).maybeSingle();
        if (biz) {
            document.getElementById('business-card').classList.remove('hidden');
            document.getElementById('biz-name').innerText = biz.business_name;
            document.getElementById('biz-category').innerText = biz.category || "Retail";
            if (biz.domain) {
                const domainEl = document.getElementById('biz-domain');
                if(domainEl) {
                    domainEl.innerText = '@' + biz.domain;
                    domainEl.classList.remove('hidden');
                }
            }
            const bizLogo = document.getElementById('biz-logo');
            if(bizLogo) {
                bizLogo.src = biz.logo_small_url || biz.logo_url || "icon/icon.png";
                bizLogo.onerror = function() { this.src = "icon/icon.png"; };
            }
        }

        // 4. FETCH COUNTS
        fetchCount('wishlist', 'user_id', userId, 'count-wishlist');
        fetchCount('messages', 'sender_id', userId, 'count-messages');
        fetchCount('posts', 'user_id', userId, 'count-products');

    } catch (error) {
        console.error("Error loading user data:", error);
    }
}

async function loadUserListings(userId) {
    try {
        const { data: posts } = await sbClient.from('posts').select('data').eq('user_id', userId).limit(2);
        if (posts && posts.length > 0) {
            const container = document.getElementById('listings-grid');
            const wrapper = document.getElementById('listings-wrapper');
            if(wrapper) wrapper.classList.remove('hidden');
            if(container) {
                container.innerHTML = '';
                posts.forEach(post => {
                    const item = post.data;
                    if (!item) return;
                    let imgUrl = (item.images && item.images.length > 0) ? item.images[0].url : 'icon/icon.png';
                    container.innerHTML += `
                        <div class="listing-card animate__animated animate__fadeIn">
                            <img src="${imgUrl}" class="listing-img" onerror="this.src='icon/icon.png'">
                            <div>
                                <div class="listing-name">${item.productName || "Untitled"}</div>
                                <div class="listing-price">${item.productPrice ? Number(item.productPrice).toLocaleString() : ""}</div>
                            </div>
                        </div>`;
                });
            }
        }
    } catch (e) {
        console.error("Error loading listings", e);
    }
}

async function fetchCount(table, column, id, elementId) {
    try {
        const el = document.getElementById(elementId);
        if(!el) return;
        const { count } = await sbClient.from(table).select('*', { count: 'exact', head: true }).eq(column, id);
        if (count !== null) el.innerText = count;
    } catch (e) {}
}

async function handleDelete() {
    if(!confirm("Are you sure? This cannot be undone.")) return;
    const btn = document.getElementById('btn-delete');
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Deleting...';
    btn.disabled = true;

    const { error } = await sbClient.rpc('delete_user_account');

    if (error) {
        alert("Error: " + error.message);
        btn.innerHTML = 'Permanently Delete Everything';
        btn.disabled = false;
    } else {
        await sbClient.auth.signOut();
        document.getElementById('view-dashboard').style.display = 'none';
        document.getElementById('view-success').classList.remove('hidden');
    }
}