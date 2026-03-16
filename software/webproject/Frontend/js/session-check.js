//session check
function checkSession(requiredType) {
    fetch('/isLoggedIn')
        .then(response => {
            if (response.status === 403) {
                window.location.href = '/index.html';
                return null;
            }
            return response.json();
        })
        .then(user => {
            if (!user) return;
            if (requiredType === 'user' && !user.username) {
                window.location.href = '/bandDashboard.html';
            } else if (requiredType === 'band' && !user.band_name) {
                window.location.href = '/userDashboard.html';
            }
        })
        .catch(error => {
            console.error('Session check failed:', error);
            window.location.href = '/index.html';
        });
}

//prevent access to other pages when logged in
function preventLoggedInAccess() {
    fetch('/isLoggedIn')
        .then(response => {
            if (response.status === 200) {
                return response.json();
            }
            return null;
        })
        .then(user => {
            if (user) {
                if (user.username) {
                    window.location.href = '/userDashboard.html';
                } else if (user.band_name) {
                    window.location.href = '/bandDashboard.html';
                }
            }
        })
        .catch(error => {
        });
}