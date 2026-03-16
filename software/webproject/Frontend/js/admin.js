// Admin Login
function adminLogin(event) {
    event.preventDefault();
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;
    
    fetch('/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
    })
    .then(res => res.json())
    .then(data => {
        if (data.admin) {
            window.location.href = 'adminDashboard.html';
        } else {
            document.getElementById('error-message').style.display = 'block';
            document.getElementById('error-message').textContent = data.error || 'Invalid credentials';
        }
    })
    .catch(() => {
        document.getElementById('error-message').style.display = 'block';
        document.getElementById('error-message').textContent = 'Connection error';
    });
}

//Dasboard
if (window.location.pathname.includes('adminDashboard.html')) {
    let users = [];
    let reviews = [];
    
    fetch('/admin/isLoggedIn')
        .then(res => {
            if (!res.ok) throw new Error();
            return res.json();
        })
        .then(admin => {
            document.getElementById('adminUsername').textContent = 'Admin: ' + escapeHtml(admin.username);
            loadAll();
        })
        .catch(() => window.location.href = 'admin-login.html');
    
    function loadAll() {
        fetch('/users').then(r => r.json()).then(data => { users = data; showUsers(data); });
        fetch('/admin/reviews').then(r => r.json()).then(data => { reviews = data; filterReviews(); });
        loadStats();
    }
    //logout
    window.logoutAdmin = () => {
        fetch('/admin/logout', { method: 'POST' }).then(() => window.location.href = 'admin-login.html');
    };
    
    //navigation
    window.showSection = (name) => {
        ['users', 'reviews', 'statistics'].forEach(s => {
            document.getElementById(s + '-section').style.display = s === name ? 'block' : 'none';
        });
    };
    
    //users
    function showUsers(list) {
        let html = '<table><tr><th>ID</th><th>Username</th><th>Email</th><th>Name</th><th>City</th><th>Phone</th><th>Actions</th></tr>';
        list.forEach(u => {
            html += `<tr>
                <td>${escapeHtml(u.user_id)}</td>
                <td>${escapeHtml(u.username)}</td>
                <td>${escapeHtml(u.email)}</td>
                <td>${escapeHtml(u.firstname)} ${escapeHtml(u.lastname)}</td>
                <td>${escapeHtml(u.city) || '-'}</td>
                <td>${escapeHtml(u.telephone)}</td>
                <td><button class="button delete" onclick="deleteUser('${escapeHtml(u.username)}')">Delete</button></td>
            </tr>`;
        });
        document.getElementById('usersTable').innerHTML = html + '</table>';
    }
    
    //search users
    const searchBox = document.getElementById('userSearch');
    if (searchBox) {
        searchBox.onkeyup = () => {
            const term = searchBox.value.toLowerCase();
            const filtered = users.filter(u => 
                u.username.toLowerCase().includes(term) ||
                u.email.toLowerCase().includes(term) ||
                (u.firstname + ' ' + u.lastname).toLowerCase().includes(term)
            );
            showUsers(filtered);
        };
    }
    
    //delete user
    window.deleteUser = (username) => {
        if (!confirm(`Delete user "${username}"?`)) return;
        fetch(`/admin/users/${username}`, { method: 'DELETE' })
            .then(r => r.json())
            .then(() => {
                alert('User deleted');
                fetch('/users').then(r => r.json()).then(data => { users = data; showUsers(data); });
            });
    };
    
    //reviews
    window.filterReviews = () => {
        const filter = document.querySelector('input[name="reviewFilter"]:checked').value;
        let list = reviews;
        if (filter === 'pending') list = reviews.filter(r => r.status === 'pending');
        if (filter === 'published') list = reviews.filter(r => r.status === 'published');
        showReviews(list);
    };
    
    function showReviews(list) {
        let html = '<table><tr><th>ID</th><th>Band</th><th>Sender</th><th>Review</th><th>Rating</th><th>Date</th><th>Status</th><th>Actions</th></tr>';
        list.forEach(r => {
            const actions = r.status === 'pending' 
                ? `<button class="button" onclick="reviewAction(${r.review_id}, 'approve')">Approve</button>
                   <button class="button reject" onclick="reviewAction(${r.review_id}, 'reject')">Reject</button>`
                : '-';
            html += `<tr>
                <td>${escapeHtml(r.review_id)}</td>
                <td>${escapeHtml(r.band_name)}</td>
                <td>${escapeHtml(r.sender)}</td>
                <td>${escapeHtml(r.review)}</td>
                <td>${'⭐'.repeat(r.rating)}</td>
                <td>${escapeHtml(new Date(r.date_time).toLocaleString())}</td>
                <td>${escapeHtml(r.status)}</td>
                <td>${actions}</td>
            </tr>`;
        });
        document.getElementById('reviewsTable').innerHTML = html + '</table>';
    }
    
    window.reviewAction = (id, action) => {
        if (!confirm(`${action} this review?`)) return;
        fetch(`/admin/reviews/${id}/${action}`, { method: 'PUT' })
            .then(() => {
                alert('Review ' + action + 'd');
                fetch('/admin/reviews').then(r => r.json()).then(data => { reviews = data; filterReviews(); });
            });
    };
    
    //analytics
    google.charts.load('current', {'packages':['corechart']});
    
    function loadStats() {
        fetch('/admin/statistics')
            .then(r => r.json())
            .then(stats => {
                document.getElementById('totalUsers').textContent = stats.usersCount || 0;
                document.getElementById('totalBands').textContent = stats.bandsCount || 0;
                document.getElementById('totalPublicEvents').textContent = stats.eventsCount.public || 0;
                document.getElementById('totalPrivateEvents').textContent = stats.eventsCount.private || 0;
                document.getElementById('totalRevenue').textContent = Number(stats.revenue || 0).toFixed(2);
                google.charts.setOnLoadCallback(() => drawCharts(stats));
            })
            .catch(err => console.error('Stats error:', err));
    }
    
    function drawCharts(stats) {
        //pie chart
        const cityData = new google.visualization.DataTable();
        cityData.addColumn('string', 'City');
        cityData.addColumn('number', 'Bands');
        stats.bandsPerCity.forEach(c => cityData.addRow([c.band_city, c.count]));
        new google.visualization.PieChart(document.getElementById('bandsPerCityChart'))
            .draw(cityData, { title: 'Bands per City', pieHole: 0.4 });
        
        //event chart
        const evData = google.visualization.arrayToDataTable([
            ['Type', 'Count'],
            ['Public', stats.eventsCount.public],
            ['Private', stats.eventsCount.private]
        ]);
        new google.visualization.ColumnChart(document.getElementById('eventsDistributionChart'))
            .draw(evData, { title: 'Events', legend: 'none', colors: ['#4CAF50'] });
        
        //users-bands chart
        const ubData = google.visualization.arrayToDataTable([
            ['Type', 'Count'],
            ['Users', stats.usersCount],
            ['Bands', stats.bandsCount]
        ]);
        new google.visualization.ColumnChart(document.getElementById('usersBandsChart'))
            .draw(ubData, { title: 'Users vs Bands', legend: 'none', colors: ['#2196F3'] });
    }
}
