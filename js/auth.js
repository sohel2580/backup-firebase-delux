/**
 * Authentication Logic - Deep Fix for Redirection Loop
 */

// 1. সেশন ক্লিয়ার করার লজিক (?clear=1)
const urlParams = new URLSearchParams(window.location.search);
if (urlParams.get('clear') === '1') {
    localStorage.clear();
    sessionStorage.clear();
    auth.signOut().then(() => {
        window.location.replace("index.html");
    });
}

/**
 * Robust Page Detection
 * Cloudflare অনেক সময় .html এক্সটেনশন হাইড করে ফেলে, তাই আমরা
 * সরাসরি শব্দের উপস্থিতি চেক করছি।
 */
function isDashboardPage() {
    const path = window.location.pathname.toLowerCase();
    return path.includes("dashboard");
}

function isLoginPage() {
    const path = window.location.pathname.toLowerCase();
    // যদি পাথে dashboard না থাকে এবং পাথ / অথবা index হয়
    return !isDashboardPage() && (path === "/" || path === "" || path.includes("index") || path.includes("login"));
}

// Global flag to prevent multiple redirects in one session
let isRedirecting = false;

// Monitor Auth State
auth.onAuthStateChanged(async (user) => {
    if (isRedirecting) return;

    const onDashboard = isDashboardPage();

    if (user) {
        // ইউজার লগইন করা আছে
        if (!onDashboard) {
            console.log("Redirecting to Dashboard...");
            isRedirecting = true;
            window.location.replace("dashboard.html");
        } else {
            // অলরেডি ড্যাশবোর্ডে থাকলে ডাটা লোড করো
            console.log("User verified on Dashboard.");
            if (typeof initDashboardData === "function") {
                initDashboardData(user);
            }
        }
    } else {
        // ইউজার লগআউট অবস্থায় আছে
        if (onDashboard) {
            console.log("Unauthorized - Redirecting to Login...");
            isRedirecting = true;
            window.location.replace("index.html");
        }
    }
});

async function handleGoogleLogin() {
    const provider = new firebase.auth.GoogleAuthProvider();
    const errorEl = document.getElementById('login-error');
    if(errorEl) errorEl.style.display = 'none';

    try {
        const result = await auth.signInWithPopup(provider);
        const idToken = await result.user.getIdToken();

        const response = await fetch(`${CONFIG.WORKER_URL}auth/verify-google`, {
            headers: { "Authorization": `Bearer ${idToken}` }
        });

        const text = await response.text();
        let data;
        try {
            data = JSON.parse(text);
        } catch(e) {
            throw new Error("Invalid response from verification server.");
        }

        if (response.ok) {
            // Success - onAuthStateChanged will handle redirect
        } else {
            if(errorEl) {
                errorEl.innerText = "Denied: " + (data.error || "Authorized Admin only.");
                errorEl.style.display = 'block';
            }
            auth.signOut();
        }
    } catch (e) {
        if(errorEl) {
            errorEl.innerText = "Login Failed: " + e.message;
            errorEl.style.display = 'block';
        }
    }
}

function handleLogout() {
    auth.signOut().then(() => {
        window.location.replace("index.html");
    });
}
