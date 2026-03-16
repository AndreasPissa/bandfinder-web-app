let map;
let allEvents = [];
let markers = [];

//default centre and zoom
const DEFAULT_CENTER = [35.3387, 25.1442];
const DEFAULT_ZOOM = 13;
document.addEventListener('DOMContentLoaded', function() {
    initMap();
    loadPublicEvents();
});
//Initialize map
function initMap() {
    map = L.map('map').setView(DEFAULT_CENTER, DEFAULT_ZOOM);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors',
        maxZoom: 19
    }).addTo(map);
}
//Load public events
function loadPublicEvents() {
    fetch('/publicEvents')
        .then(response => response.json())
        .then(data => {
            if (data.status === 'success') {
                allEvents = data.data || [];
                displayEventsOnMap(allEvents);
            } else {
                console.error('Failed to load events');
            }
        })
        .catch(error => {
            console.error('Error loading events:', error);
        });
}
function displayEventsOnMap(events) {
    markers.forEach(marker => map.removeLayer(marker));
    markers = [];
    if (!events || events.length === 0) {
        return;
    }
    events.forEach(event => {
        if (event.event_lat && event.event_lon) {
            const lat = parseFloat(event.event_lat);
            const lon = parseFloat(event.event_lon);
            
            if (!isNaN(lat) && !isNaN(lon)) {
                addMarkerToMap(event, lat, lon);
            }
        }
    });
    //fit all markers in view
    if (markers.length > 0) {
        const group = L.featureGroup(markers);
        map.fitBounds(group.getBounds().pad(0.1));
    }
}

function addMarkerToMap(event, lat, lon) {
    //create icon
    const icon = L.divIcon({
        html: `<div style="background-color: #2b0fcb; width: 30px; height: 30px; border-radius: 50%; display: flex; align-items: center; justify-content: center; color: white; font-weight: bold; box-shadow: 0 2px 6px rgba(0,0,0,0.3);">📍</div>`,
        className: 'custom-marker',
        iconSize: [30, 30],
        iconAnchor: [15, 15]
    });
    
    const marker = L.marker([lat, lon], { icon: icon }).addTo(map);
    //create popup content
    const popupContent = createPopupContent(event);
    marker.bindPopup(popupContent);
    markers.push(marker);
}
//Create popup content
function createPopupContent(event) {
    const eventDate = new Date(event.event_datetime);
    const formattedDate = eventDate.toLocaleDateString('el-GR', {
        weekday: 'short',
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
    const formattedTime = eventDate.toLocaleTimeString('el-GR', {
        hour: '2-digit',
        minute: '2-digit'
    });
    
    return `
        <div style="padding: 10px; min-width: 200px;">
            <h3 style="margin: 0 0 10px 0; color: #2b0fcb;">${event.band_name}</h3>
            <p style="margin: 5px 0; font-weight: bold;">${event.event_type || 'Live Event'}</p>
            <p style="margin: 5px 0;">📅 ${formattedDate}</p>
            <p style="margin: 5px 0;">🕐 ${formattedTime}</p>
            <p style="margin: 5px 0;">📍 ${event.event_city}, ${event.event_address || 'TBA'}</p>
            ${event.music_genres ? `<p style="margin: 5px 0;">🎵 ${event.music_genres}</p>` : ''}
            ${event.participants_price ? `<p style="margin: 5px 0;">💵 €${event.participants_price}</p>` : ''}
            ${event.event_description ? `<p style="margin: 10px 0 5px 0; font-size: 12px; color: #666;">${event.event_description}</p>` : ''}
            <a href="band-profile.html?name=${encodeURIComponent(event.band_name)}" 
               style="display: inline-block; margin-top: 10px; padding: 8px 15px; background: #2b0fcb; color: white; text-decoration: none; border-radius: 5px; font-size: 14px;">
                View Band Profile
            </a>
        </div>
    `;
}