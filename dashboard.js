// --- CONFIGURATION ---

let sbClient;
let currentUserId;
let currentUserEmail;
let userCounts = {
    posts: 0,
    wishlist: 0,
    messages: 0,
    swaps: 0
};
let hasBusiness = false;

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
    
    // Set up auth state listener
    sbClient.auth.onAuthStateChange(async (event, session) => {
        if (session && event === 'SIGNED_IN') {
            console.log("User Logged In:", session.user.email);
            currentUserId = session.user.id;
            currentUserEmail = session.user.email;
            updateUI(session);
        } else if (!session) {
            console.log("User logged out or no session");
            redirectToLogin();
        }
    });
    
    // Check current user on page load
    checkUser();
}

// Initialize when page loads
window.addEventListener('load', initSupabase);

// ==========================================
// AUTHENTICATION & USER CHECKS
// ==========================================

// --- CHECK IF USER IS LOGGED IN ---
async function checkUser() {
    const { data: { session } } = await sbClient.auth.getSession();

    if (session) {
        console.log("User logged in:", session.user.email);
        currentUserId = session.user.id;
        currentUserEmail = session.user.email;
        updateUI(session);
    } else {
        console.log("No session. Redirecting to login...");
        redirectToLogin();
    }
}

// --- REDIRECT TO LOGIN ---
function redirectToLogin() {
    window.location.href = 'login.html';
}

// --- GO BACK ---
function goBack() {
    // Show keep account page
    document.getElementById('main-content').style.display = 'none';
    document.getElementById('keep-account-view').classList.add('show');
    
    // Update counts in keep account view
    document.getElementById('keep-listings-count').innerText = userCounts.posts || '0';
    document.getElementById('keep-wishlist-count').innerText = userCounts.wishlist || '0';
    document.getElementById('keep-swaps-count').innerText = userCounts.swaps || '0';
    document.getElementById('keep-messages-count').innerText = userCounts.messages || '0';
}

// --- GO BACK TO DASHBOARD ---
function goToDashboard() {
    location.reload();
}

// --- GO TO LOGIN ---
function goToLogin() {
    window.location.href = 'login.html';
}

// --- LOGOUT FUNCTION ---
async function handleLogout() {
    await sbClient.auth.signOut();
    redirectToLogin();
}

// ==========================================
// DATA LOADING LOGIC
// ==========================================

// Helper to update UI
async function updateUI(session) {
    await loadUserData(session.user.id, session.user.email);
    await loadBusinessProfile(session.user.id);
    await loadDataCounts(session.user.id);
    displayDataPreview(session.user.id);
}

async function loadUserData(userId, userEmail) {
    try {
        // 1. FETCH PROFILE
        const { data: profile } = await sbClient.from('nexususers').select('*').eq('id', userId).maybeSingle();

        if (profile) {
            document.getElementById('user-name').innerText = profile.name || "Nexus User";
            document.getElementById('user-email').innerText = userEmail;
            
            if (profile.avatar_url && profile.avatar_url.length > 5) {
                document.getElementById('user-avatar').src = profile.avatar_url;
            } else {
                document.getElementById('user-avatar').src = `https://ui-avatars.com/api/?name=${profile.name || 'User'}&background=8b5cf6&color=fff&size=300`;
            }
            
            // Set role
            const roleEl = document.getElementById('user-role');
            if (profile.role) {
                roleEl.innerText = profile.role.charAt(0).toUpperCase() + profile.role.slice(1);
            }
            
            // Set verified badge
            if (profile.is_verified) {
                document.getElementById('verify-badge').style.display = 'inline-block';
            }
        }
    } catch (error) {
        console.error("Error loading user data:", error);
    }
}

async function loadBusinessProfile(userId) {
    try {
        const { data: biz } = await sbClient.from('business_profiles').select('*').eq('user_id', userId).maybeSingle();
        
        if (biz) {
            hasBusiness = true;
            document.getElementById('business-section').classList.remove('hidden');
            document.getElementById('summary-type').innerText = 'Business Account';
            document.getElementById('summary-listings-item').style.display = 'flex';
            
            // Basic info
            document.getElementById('biz-name').innerText = biz.business_name || "My Store";
            document.getElementById('biz-category').innerText = biz.category || "Category";
            document.getElementById('biz-description').innerText = biz.business_description || "";
            
            // Domain
            if (biz.domain) {
                document.getElementById('biz-domain').innerText = '@' + biz.domain;
            }
            
            // Logo
            if (biz.logo_small_url || biz.logo_url) {
                document.getElementById('biz-logo').src = biz.logo_small_url || biz.logo_url;
                document.getElementById('biz-logo').onerror = function() { 
                    this.src = "icon/icon.png"; 
                };
            }
            
            // Stats
            document.getElementById('biz-followers').innerText = biz.follower_count || 0;
            document.getElementById('biz-following').innerText = biz.following_count || 0;
            document.getElementById('biz-rating').innerText = (parseFloat(biz.average_rating) || 0).toFixed(1);
            document.getElementById('biz-reviews').innerText = biz.total_reviews || 0;
        } else {
            document.getElementById('summary-type').innerText = 'Personal Account';
        }
    } catch (error) {
        console.error("Error loading business profile:", error);
        document.getElementById('summary-type').innerText = 'Personal Account';
    }
}

async function loadDataCounts(userId) {
    try {
        // Get posts count
        const { count: postsCount } = await sbClient
            .from('posts')
            .select('*', { count: 'exact', head: true })
            .eq('user_id', userId);
        userCounts.posts = postsCount || 0;

        // Get wishlist count
        const { count: wishlistCount } = await sbClient
            .from('wishlist')
            .select('*', { count: 'exact', head: true })
            .eq('user_id', userId);
        userCounts.wishlist = wishlistCount || 0;

        // Get messages count
        const { count: messagesCount } = await sbClient
            .from('messages')
            .select('*', { count: 'exact', head: true })
            .eq('sender_id', userId);
        userCounts.messages = messagesCount || 0;

        // Get swap items count
        const { count: swapsCount } = await sbClient
            .from('swap_items')
            .select('*', { count: 'exact', head: true })
            .eq('owner_id', userId);
        userCounts.swaps = swapsCount || 0;

        updateSummary();
    } catch (error) {
        console.error("Error loading counts:", error);
    }
}

function updateSummary() {
    const total = userCounts.posts + userCounts.wishlist + userCounts.messages + userCounts.swaps;
    document.getElementById('summary-total').innerText = total;
    document.getElementById('summary-posts').innerText = userCounts.posts;
    document.getElementById('summary-wishlist').innerText = userCounts.wishlist;
    document.getElementById('summary-messages').innerText = userCounts.messages;
    document.getElementById('summary-swaps').innerText = userCounts.swaps;
    
    if (hasBusiness) {
        document.getElementById('summary-listings').innerText = userCounts.posts;
    }
}

async function displayDataPreview(userId) {
    const grid = document.getElementById('user-data-grid');
    grid.innerHTML = '';

    // Create cards for each data type
    const dataCards = [];

    // Wishlist card
    if (userCounts.wishlist > 0) {
        dataCards.push({
            type: 'Wishlist',
            icon: 'fa-heart',
            count: userCounts.wishlist,
            color: '#ef4444'
        });
    }

    // Listings/Posts card
    if (userCounts.posts > 0) {
        dataCards.push({
            type: 'Listings',
            icon: 'fa-box',
            count: userCounts.posts,
            color: '#f97316'
        });
    }

    // Swap Items card
    if (userCounts.swaps > 0) {
        dataCards.push({
            type: 'Swap Items',
            icon: 'fa-arrows-alt-h',
            count: userCounts.swaps,
            color: '#06b6d4'
        });
    }

    // Messages card
    if (userCounts.messages > 0) {
        dataCards.push({
            type: 'Messages',
            icon: 'fa-envelope',
            count: userCounts.messages,
            color: '#0ea5e9'
        });
    }

    // If user has business, add business data
    if (hasBusiness) {
        try {
            const { data: biz } = await sbClient
                .from('business_profiles')
                .select('*')
                .eq('user_id', userId)
                .maybeSingle();
            
            if (biz) {
                dataCards.push({
                    type: 'Business Profile',
                    icon: 'fa-store',
                    details: `${biz.business_name}\n${biz.follower_count || 0} followers`,
                    color: '#8b5cf6'
                });
            }
        } catch (error) {
            console.error("Error loading business data:", error);
        }
    }

    // Display cards
    dataCards.forEach(card => {
        const cardHTML = `
            <div class="data-card">
                <div class="card-type" style="background: ${card.color}20; color: ${card.color}; border: 1px solid ${card.color}40;">
                    <i class="fas ${card.icon}"></i> ${card.type}
                </div>
                <div class="card-title">
                    ${card.count ? card.count + ' item' + (card.count > 1 ? 's' : '') : card.type}
                </div>
                ${card.details ? `<div class="card-details">${card.details.split('\n').map(d => '<div>' + d + '</div>').join('')}</div>` : ''}
            </div>
        `;
        grid.innerHTML += cardHTML;
    });

    // If no data, show message
    if (dataCards.length === 0) {
        grid.innerHTML = '<div class="data-card" style="grid-column: 1/-1;"><p style="color: #a1a1aa; text-align: center;">No data to delete</p></div>';
    }
}

// ==========================================
// ACCOUNT DELETION
// ==========================================

async function handleDelete() {
    const confirmMessage = hasBusiness 
        ? `You are about to delete your BUSINESS account along with all data:\n- Business Profile: "${document.getElementById('biz-name').innerText}"\n- ${userCounts.posts} listings\n- ${userCounts.swaps} swap items\n- ${userCounts.wishlist} wishlist items\n- ${userCounts.messages} messages\n\nThis cannot be undone. Type "DELETE" to confirm.`
        : `You are about to permanently delete your account and all data:\n- ${userCounts.posts} listings\n- ${userCounts.swaps} swap items\n- ${userCounts.wishlist} wishlist items\n- ${userCounts.messages} messages\n\nThis cannot be undone. Type "DELETE" to confirm.`;

    const confirmation = prompt(confirmMessage);
    
    if (confirmation !== 'DELETE') {
        alert('Deletion cancelled.');
        return;
    }

    const btn = document.querySelector('.btn-delete');
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Deleting your account...';
    btn.disabled = true;

    try {
        // Delete all user data from all tables
        await deleteAllUserData(currentUserId);
        
        // Delete the user account itself
        await sbClient.auth.admin.deleteUser(currentUserId);
        
        // Show deleted view
        document.getElementById('main-content').style.display = 'none';
        document.getElementById('deleted-view').classList.add('show');
        
        // Show business profile deleted message if user had one
        if (hasBusiness) {
            document.getElementById('removed-business').style.display = 'list-item';
        }
        
        // Sign out
        await sbClient.auth.signOut();
        
        setTimeout(() => {
            window.location.href = 'login.html';
        }, 5000);
        
    } catch (err) {
        console.error("Delete error:", err);
        
        // If admin delete fails, try using RPC function
        try {
            const { error } = await sbClient.rpc('delete_user_account');
            
            if (error) {
                throw error;
            }
            
            // If RPC succeeds, show deleted view
            document.getElementById('main-content').style.display = 'none';
            document.getElementById('deleted-view').classList.add('show');
            
            if (hasBusiness) {
                document.getElementById('removed-business').style.display = 'list-item';
            }
            
            await sbClient.auth.signOut();
            
            setTimeout(() => {
                window.location.href = 'login.html';
            }, 5000);
            
        } catch (rpcErr) {
            console.error("RPC Delete error:", rpcErr);
            alert("An error occurred while deleting your account. Please try again.");
            btn.innerHTML = '<i class="fas fa-trash"></i> Delete Everything';
            btn.disabled = false;
        }
    }
}

// Function to delete all user data from all tables
async function deleteAllUserData(userId) {
    const deletionTasks = [
        // Direct user references
        { table: 'wishlists', column: 'user_id' },
        { table: 'wishlist', column: 'user_id' },
        { table: 'cart_items', column: 'user_id' },
        { table: 'orders', column: 'user_id' },
        { table: 'reviews', column: 'user_id' },
        { table: 'notifications', column: 'user_id' },
        { table: 'verification_submissions', column: 'user_id' },
        { table: 'deletion_surveys', column: 'user_id' },
        { table: 'error_logs', column: 'user_id' },
        { table: 'profile_tokens', column: 'user_id' },
        { table: 'user_fcm_tokens', column: 'user_id' },
        
        // User as owner/sender/actor
        { table: 'posts', column: 'user_id' },
        { table: 'swap_items', column: 'owner_id' },
        { table: 'swap_watchlist', column: 'user_id' },
        { table: 'swap_offers', column: 'sender_id' },
        { table: 'chat_messages', column: 'sender_id' },
        { table: 'chat_room_participants', column: 'user_id' },
        { table: 'chat_rooms', column: 'user_id' },
        { table: 'comments', column: 'user_id' },
        { table: 'post_comments', column: 'user_id' },
        { table: 'followers', column: 'user_id' },
        { table: 'business_profiles', column: 'user_id' },
        { table: 'market_orders', column: 'buyer_id' },
        { table: 'reports', column: 'reporter_id' },
        { table: 'deleted_messages', column: 'user_id' },
        { table: 'story_views', column: 'viewer_id' },
        { table: 'notification_reads', column: 'user_id' }, // if exists
        
        // User as receiver
        { table: 'swap_offers', column: 'receiver_id' },
        { table: 'user_blocks', column: 'blocker_id' },
        { table: 'user_blocks', column: 'blocked_id' },
        
        // Business-related (cascade from user)
        { table: 'stories', column: 'business_id' }, // via business_profiles
        { table: 'business_verifications', column: 'business_profile_id' }, // via business_profiles
        
        // Finally, the user profile itself
        { table: 'nexususers', column: 'id' },
    ];

    console.log(`🗑️ Starting deletion process for user: ${userId}`);
    console.log(`📋 Will attempt to delete from ${deletionTasks.length} tables/columns`);

    let successCount = 0;
    let failureCount = 0;

    for (const task of deletionTasks) {
        try {
            const { error, count } = await sbClient
                .from(task.table)
                .delete()
                .eq(task.column, userId);
            
            if (error) {
                console.warn(`⚠️  Warning deleting from ${task.table} (${task.column}):`, error.message);
                failureCount++;
            } else {
                console.log(`✅ Deleted ${count || 0} rows from ${task.table} (where ${task.column} = ${userId})`);
                successCount++;
            }
        } catch (err) {
            console.warn(`❌ Error deleting from ${task.table} (${task.column}):`, err.message);
            failureCount++;
            // Continue with next table even if one fails
        }
    }

    console.log(`\n📊 Deletion Summary:`);
    console.log(`✅ Successful deletions: ${successCount}`);
    console.log(`❌ Failed/Skipped deletions: ${failureCount}`);
    console.log(`🎯 Total tables processed: ${successCount + failureCount}`);
}
