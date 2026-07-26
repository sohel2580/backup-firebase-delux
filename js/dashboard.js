/**
 * FINAL OPTIMIZED DASHBOARD - Built for Speed & Reliability
 */

let idToken = null;

async function initDashboardData(user) {
    if (!user) return;
    try {
        idToken = await user.getIdToken();
        document.getElementById('welcome-msg').innerText = `Welcome, ${user.displayName || 'Admin'}`;

        // Start parallel loading
        refreshAllStats();

        document.getElementById('last-update').innerText = "Dashboard Ready: " + new Date().toLocaleTimeString();
    } catch (e) {
        console.error("Dashboard Init Failed:", e);
    }
}

async function fetchFromWorker(path) {
    if (!idToken && auth.currentUser) idToken = await auth.currentUser.getIdToken();

    // Ensure we always fetch from the ROOT of the worker to avoid path nesting
    const baseUrl = window.location.origin + "/";

    try {
        const response = await fetch(`${baseUrl}${path}`, {
            headers: { "Authorization": `Bearer ${idToken}` }
        });

        if (response.status === 401 || response.status === 403) {
            auth.signOut();
            return null;
        }

        const data = await response.json();
        return data;
    } catch (e) {
        console.error(`Fetch Error [${path}]:`, e);
        return null;
    }
}

async function refreshAllStats() {
    const loader = '<i class="fas fa-spinner fa-spin"></i>';
    ['stat-total-users', 'stat-total-balance', 'stat-pending', 'stat-success'].forEach(id => {
        document.getElementById(id).innerHTML = loader;
    });

    // 1. Total Users
    fetchFromWorker('users?shallow=true').then(data => {
        document.getElementById('stat-total-users').innerText = data ? Object.keys(data).length.toLocaleString() : 0;
    });

    // 2. Total Balance
    fetchFromWorker('wallets').then(data => {
        let total = 0;
        if (data) Object.values(data).forEach(w => total += parseFloat(w.balance || 0));
        document.getElementById('stat-total-balance').innerText = `৳ ${total.toLocaleString()}`;
    });

    // 3. Requests (Pending & Confirmed)
    fetchFromWorker('requests').then(data => {
        let p = 0, s = 0;
        if (data) {
            Object.values(data).forEach(r => {
                if (r.status === 'PENDING') p++;
                if (r.status === 'CONFIRMED') s++;
            });
        }
        document.getElementById('stat-pending').innerText = p;
        document.getElementById('stat-success').innerText = s;
    });
}

async function searchUser() {
    const query = document.getElementById('search-query').value.trim();
    if (!query) return;

    try {
        const user = await fetchFromWorker(`users/${query}`);
        if (!user) {
            alert(`User [${query}] not found in database backup.`);
            return;
        }

        const wallet = await fetchFromWorker(`wallets/${query}`);

        document.getElementById('user-detail-card').style.display = 'block';
        document.getElementById('profile-content').innerHTML = `
            <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap:15px; background: #252525; padding: 20px; border-radius: 10px;">
                <div><small style="color:var(--text-muted)">NAME</small><br><strong>${user.name || 'N/A'}</strong></div>
                <div><small style="color:var(--text-muted)">PHONE</small><br><strong>${user.id || query}</strong></div>
                <div><small style="color:var(--text-muted)">ROLE</small><br><span class="badge badge-${user.role}">${user.role}</span></div>
                <div><small style="color:var(--text-muted)">BALANCE</small><br><strong style="color:var(--success-color); font-size:1.2rem;">৳ ${wallet ? wallet.balance : 0}</strong></div>
            </div>
        `;

        const allLedgers = await fetchFromWorker('ledgers');
        const history = allLedgers ? Object.values(allLedgers).filter(l => l.user_id === query) : [];
        history.sort((a, b) => b.created_at - a.created_at);

        document.getElementById('history-card').style.display = 'block';
        const tbody = document.getElementById('history-body');
        tbody.innerHTML = history.length > 0 ? history.slice(0, 50).map(l => `
            <tr>
                <td><small>${new Date(l.created_at).toLocaleString()}</small></td>
                <td>${l.reason || 'Transaction'}</td>
                <td style="color: ${parseFloat(l.amount) >= 0 ? 'var(--success-color)' : 'var(--danger-color)'}; font-weight:700;">৳ ${l.amount}</td>
                <td>৳ ${l.balance_after || 'N/A'}</td>
            </tr>
        `).join('') : '<tr><td colspan="4" style="text-align:center;">No history found.</td></tr>';

    } catch (e) {
        alert("Intelligence Error: " + e.message);
    }
}
