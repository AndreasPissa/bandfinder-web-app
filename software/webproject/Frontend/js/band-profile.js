let currentBand = null;
let bandPublicEvents = [];
const urlParams = new URLSearchParams(window.location.search);
const bandName = urlParams.get('name');
//Initialize
document.addEventListener('DOMContentLoaded', function() {
    if (!bandName) {
        showError('No band specified');
        return;
    }
    
    loadBandProfile(bandName);
    loadBandPublicEvents(bandName);
});

function loadBandProfile(bandName) {
    fetch('/bands')
        .then(response => response.json())
        .then(bands => {
            if (Array.isArray(bands)) {
                currentBand = bands.find(b => b.band_name === bandName);
                if (currentBand) {
                    displayBandProfile(currentBand);
                    logProfileVisit(currentBand.band_id);
                } else {
                    showError('Band not found');
                }
            } else {
                showError('Failed to load band information');
            }
        })
        .catch(error => {
            console.error('Error loading band:', error);
            showError('Error loading band profile');
        });
}
function logProfileVisit(bandId) {
    fetch(`/band/profile/${bandId}/visit`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        }
    }).catch(error => {
        console.error('Error logging visit:', error);
    });
}

function displayBandProfile(band) {
    const initial = band.band_name.charAt(0).toUpperCase();
    document.getElementById('bandAvatar').textContent = initial;
    document.getElementById('bandName').textContent = band.band_name;
    const genre = band.music_genres || 'Various';
    document.getElementById('bandGenre').textContent = `🎵 ${genre}`;
    const city = band.band_city || 'Location not specified';
    document.getElementById('bandCity').textContent = `📍 ${city}`;
    const yearFormed = band.foundedYear;
    if (yearFormed) {
        document.getElementById('bandYear').textContent = `📅 Formed ${yearFormed}`;
    } else {
        document.getElementById('bandYear').style.display = 'none';
    }
    const description = band.band_description || 'No description available for this band.';
    document.getElementById('bandDescription').textContent = description;
    const phone = band.telephone || 'Not available';
    document.getElementById('bandPhone').textContent = phone;
    const email = band.email || 'Not available';
    document.getElementById('bandEmail').textContent = email;
}

function loadBandPublicEvents(bandName) {
    fetch('/publicEvents')
        .then(response => response.json())
        .then(data => {
            if (data.status === 'success') {
                const allEvents = data.data || [];
                bandPublicEvents = allEvents.filter(e => e.band_name === bandName && e.event_type !== 'unavailable');
                displayPublicEvents(bandPublicEvents);
            } else {
                showEmptyEvents();
            }
        })
        .catch(error => {
            console.error('Error loading events:', error);
            showEmptyEvents();
        });
}

function displayPublicEvents(events) {
    const container = document.getElementById('publicEventsContainer');
    if (!events || events.length === 0) {
        showEmptyEvents();
        return;
    }
    const sortedEvents = events.sort((a, b) => new Date(a.event_datetime) - new Date(b.event_datetime));
    container.innerHTML = sortedEvents.map(event => createEventCard(event)).join('');
}

//event card for map
function createEventCard(event) {
    const eventDate = new Date(event.event_datetime);
    const formattedDate = eventDate.toLocaleDateString('el-GR', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
    
    const formattedTime = eventDate.toLocaleTimeString('el-GR', {
        hour: '2-digit',
        minute: '2-digit'
    });
    
    const eventType = event.event_type || 'Live Event';
    const city = event.event_city || 'TBA';
    const venue = event.event_address || 'Venue TBA';
    const genre = event.music_genres || currentBand?.music_genres || 'Various';
    const price = event.participants_price ? `€${event.participants_price}` : 'Free';
    
    return `
        <div class="event-item">
            <div class="event-header-row">
                <div class="event-title">${eventType} - ${venue}</div>
                <div class="event-date">📅 ${formattedDate}</div>
            </div>
            <div class="event-details-row">
                <div class="event-detail-item">
                    📍 ${city}
                </div>
                <div class="event-detail-item">
                    🎵 ${genre}
                </div>
                <div class="event-detail-item">
                    🕐 ${formattedTime}
                </div>
                <div class="event-detail-item">
                    💰 ${price}
                </div>
            </div>
            ${event.event_description ? `
            <div class="event-description">
                ${event.event_description}
            </div>
            ` : ''}
        </div>
    `;
}
function showEmptyEvents() {
    document.getElementById('publicEventsContainer').innerHTML = `
        <div class="empty-events">
            <h3>📅 No upcoming public events</h3>
            <p>This band hasn not public event scheduled yet</p>
        </div>
    `;
}
function showError(message) {
    document.getElementById('bandName').textContent = 'Error';
    document.getElementById('bandDescription').textContent = message;
    document.getElementById('publicEventsContainer').innerHTML = `
        <div class="empty-events">
            <h3>${message}</h3>
            <p><a href="index.html">Return to discover bands</a></p>
        </div>
    `;
}
function showLoginPrompt() {
    openLoginModal();
}
