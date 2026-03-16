function initAuthButton() {
    fetch('/isLoggedIn')
        .then(r => {
            if (r.ok) return r.json();
            throw new Error('Not logged in');
        })
        .then(user => {
            if (user.band_name) {
                window.location.href = '/bandDashboard.html';
                return;
            }
            const authBtn = document.getElementById('authBtn');
            if (authBtn && user.username) {
                authBtn.textContent = '👤 Profile';
                authBtn.onclick = () => window.location.href = '/userDashboard.html';
            }
        })
        .catch(err => {
            const authBtn = document.getElementById('authBtn');
            if (authBtn) {
                authBtn.textContent = '➜]Login';
                authBtn.onclick = () => openLoginModal();
            }
        });
}

function handleAuthButton() {
    fetch('/isLoggedIn')
        .then(r => {
            if (r.ok) return r.json();
            throw new Error('Not logged in');
        })
        .then(user => {
            if (user.band_name) {
                window.location.href = '/bandDashboard.html';
            } else {
                window.location.href = '/userDashboard.html';
            }
        })
        .catch(err => {
            openLoginModal();
        });
}
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAuthButton);
} else {
    initAuthButton();
}
