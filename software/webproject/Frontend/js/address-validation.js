// API key
const RAPIDAPI_KEY = '23049baea2msh28d49d01b76483dp140768jsn060ab70a28af';

// Global variables
let validatedLocation = null;
let map = null;

// Initialize
document.addEventListener('DOMContentLoaded', function() {
    const verifyBtn = document.getElementById('verify-address-btn');
    if (verifyBtn) {
        verifyBtn.addEventListener('click', verifyAddress);
    }

    const showMapBtn = document.getElementById('show-map-btn');
    if (showMapBtn) {
        showMapBtn.addEventListener('click', showMap);
    }

    // Listen for address field changes
    ['country', 'city', 'address'].forEach(fieldId => {
        const field = document.getElementById(fieldId);
        if (!field) return;

        field.addEventListener('input', function() {
            const showMapBtn = document.getElementById('show-map-btn');
            if (showMapBtn) showMapBtn.style.display = 'none';

            removeMap();
            validatedLocation = null;

            const msg = document.getElementById('address-message');
            if (msg) msg.textContent = '';

            updateCoordinatesFields();
        });
    });
});

// Function to update hidden coordinate fields
function updateCoordinatesFields() {
    var form = document.querySelector('form');
    var latInput = document.getElementById('lat');
    var lonInput = document.getElementById('lon');
    
    if (!latInput) {
        latInput = document.createElement('input');
        latInput.type = 'hidden';
        latInput.id = 'lat';
        latInput.name = 'lat';
        form.appendChild(latInput);
    }
    
    if (!lonInput) {
        lonInput = document.createElement('input');
        lonInput.type = 'hidden';
        lonInput.id = 'lon';
        lonInput.name = 'lon';
        form.appendChild(lonInput);
    }
    
    if (validatedLocation) {
        latInput.value = validatedLocation.lat;
        lonInput.value = validatedLocation.lon;
    } else {
        latInput.value = '';
        lonInput.value = '';
    }
}

//Verify address
async function verifyAddress() {
    const country = document.getElementById('country').value;
    const city = document.getElementById('city').value;
    const address = document.getElementById('address').value;
    const addressMessage = document.getElementById('address-message');
    
    if (!city || !address) {
        addressMessage.textContent = 'Select all fields.';
        addressMessage.style.color = 'orange';
        return;
    }
    
    addressMessage.textContent = 'Verifying ...';
    addressMessage.style.color = 'blue';
    
    const query = `${address}, ${city}, ${country}`;
    //Call the geocoding API
    try {
        const url = new URL('https://forward-reverse-geocoding.p.rapidapi.com/v1/search');
        url.searchParams.append('q', query);
        url.searchParams.append('format', 'json');
        url.searchParams.append('addressdetails', '1');
        url.searchParams.append('limit', '5');
        
        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'x-rapidapi-key': RAPIDAPI_KEY,
                'x-rapidapi-host': 'forward-reverse-geocoding.p.rapidapi.com'
            }
        });
        
        if (!response.ok) throw new Error('API request failed');
        
        const data = await response.json();
        
        if (!data || data.length === 0) {
            addressMessage.textContent = 'Address not found.';
            addressMessage.style.color = 'red';
            validatedLocation = null;
            return;
        }
        
        const location = data[0];
        const countryCode = location.address?.country_code?.toLowerCase();
        // Check if country is Greece
        if (countryCode !== 'gr') {
            addressMessage.textContent = 'This service is available only in greece.';
            addressMessage.style.color = 'orange';
            validatedLocation = null;
            return;
        }
        
        validatedLocation = {
            lat: parseFloat(location.lat),
            lon: parseFloat(location.lon),
            display_name: location.display_name
        };
        
        // Update hidden coordinate fields
        updateCoordinatesFields();
        
        addressMessage.textContent = `Address verified: ${validatedLocation.display_name}`;
        addressMessage.style.color = 'green';
        document.getElementById('show-map-btn').style.display = 'inline-block';
        
    } catch (error) {
        addressMessage.textContent = 'Error verifying address.';
        addressMessage.style.color = 'red';
        validatedLocation = null;
        updateCoordinatesFields();
        document.getElementById('show-map-btn').style.display = 'none';
    }
}

//Set position for map
function setPosition(lat, lon) {
    const fromProjection = new OpenLayers.Projection("EPSG:4326"); 
    const toProjection = new OpenLayers.Projection("EPSG:900913"); 
    return new OpenLayers.LonLat(lon, lat).transform(fromProjection, toProjection);
}

// Add popup on marker click
function handler(position, message) {
    const popup = new OpenLayers.Popup.FramedCloud("Popup", position, null, message, null, true);
    map.addPopup(popup);
}

// Display the map
function showMap() {
    if (!validatedLocation) {
        alert('Please verify the address!');
        return;
    }
    
    removeMap();
    
    const mapDiv = document.createElement('div');
    mapDiv.id = 'Map';
    mapDiv.style.height = '250px';
    mapDiv.style.width = '300px';
    document.getElementById('map-container').appendChild(mapDiv);
    
    map = new OpenLayers.Map("Map");
    map.addLayer(new OpenLayers.Layer.OSM());
    
    const markers = new OpenLayers.Layer.Markers("Markers");
    map.addLayer(markers);
    
    const position = setPosition(validatedLocation.lat, validatedLocation.lon);
    const marker = new OpenLayers.Marker(position);
    markers.addMarker(marker);
    
    marker.events.register('mousedown', marker, function(evt) {
        handler(position, validatedLocation.display_name);
    });
    
    map.setCenter(position, 15);
}

// Remove map from DOM
function removeMap() {
    const mapContainer = document.getElementById('map-container');
    if (mapContainer) mapContainer.innerHTML = '';
    if (map) {
        map.destroy();
        map = null;
    }
}

//Address verification for priqvate events
async function verifyAddressGeneric(countryId, cityId, addressId, messageElementId, onSuccess, onError) {
    const country = document.getElementById(countryId).value;
    const city = document.getElementById(cityId).value;
    const address = document.getElementById(addressId).value;
    const msgEl = document.getElementById(messageElementId);
    if (!city || !address) {
        msgEl.textContent = 'Please fill in all address fields';
        msgEl.style.color = 'orange';
        if (onError) onError(null);
        return null;
    }  
    msgEl.textContent = 'Verifying...';
    msgEl.style.color = 'blue';
    
    const query = `${address}, ${city}, ${country}`;
    
    try {
        // Using RapidAPI geocoding
        const url = new URL('https://forward-reverse-geocoding.p.rapidapi.com/v1/search');
        url.searchParams.append('q', query);
        url.searchParams.append('format', 'json');
        url.searchParams.append('addressdetails', '1');
        url.searchParams.append('limit', '5');
        
        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'x-rapidapi-key': RAPIDAPI_KEY,
                'x-rapidapi-host': 'forward-reverse-geocoding.p.rapidapi.com'
            }
        });
        
        if (!response.ok) throw new Error('API request failed');
        
        const data = await response.json();
        
        if (!data || data.length === 0) {
            msgEl.textContent = 'Not Verified';
            msgEl.style.color = 'red';
            if (onError) onError(null);
            return null;
        }
        
        const location = data[0];
        const result = {
            lat: parseFloat(location.lat),
            lon: parseFloat(location.lon),
            display_name: location.display_name
        };
        
        msgEl.textContent = 'Verified';
        msgEl.style.color = 'green';
        if (onSuccess) onSuccess(result);
        return result;
        
    } catch (error) {
        console.error('Geocoding error:', error);
        msgEl.textContent = 'Not Verified';
        msgEl.style.color = 'red';
        if (onError) onError(error);
        return null;
    }
}