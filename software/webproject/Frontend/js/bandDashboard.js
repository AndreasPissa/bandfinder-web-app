let currentBand = null;
let privateRequests = [];
let confirmedEvents = [];
let bandAvailability = [];
let messages = [];
let reviews = [];

let bookedDates = [];
let currentMonth = new Date().getMonth();
let currentYear = new Date().getFullYear();
let availabilityDates = [];

//check login
fetch('/isLoggedIn')
    .then(r => {
        if (!r.ok) throw new Error();
        return r.json();
    })
    .then(band => {
        currentBand = band;
        document.getElementById('bandInfo').textContent = 'Welcome, ' + escapeHtml(band.band_name);
        loadAll();
    })
    .catch(() => window.location.href = 'index.html');

//load all data
function loadAll() {
    loadRequests();
    loadEvents();
    loadAvailability();
    loadMessages();
    loadReviews();
    loadAnalytics();
}

//load private event requests
function loadRequests() {
    fetch('/band/requests')
        .then(r => r.json())
        .then(data => {
            if (!Array.isArray(data)) {
                return;
            }
            privateRequests = data;
            displayRequests();
        })
        .catch(err => console.error('Error loading requests:', err));
}

//show requests
function displayRequests() {
    const requested = privateRequests.filter(req => req.status === 'requested');
    
    if (requested.length === 0) {
        document.getElementById('requestsTable').innerHTML = '<p>No event requests found.</p>';
        return;
    }

    let html = '<table class="data-table"><tr><th>User</th><th>Event Type</th><th>Date & Time</th><th>Location</th><th>Status</th><th>Action</th></tr>';
    
    requested.forEach(req => {
        const dateTime = new Date(req.date_time).toLocaleString();
        html += `<tr>
            <td>${escapeHtml(req.user_firstname || 'N/A')}</td>
            <td>${escapeHtml(req.event_type)}</td>
            <td>${dateTime}</td>
            <td>${escapeHtml(req.city)}</td>
            <td>${escapeHtml(req.status)}</td>
            <td>
                ${req.status === 'requested' ? `
                    <button class="button" onclick="respondToRequest(${req.private_event_id}, 'accepted')">Accept</button>
                    <button class="button reject" onclick="respondToRequest(${req.private_event_id}, 'rejected')">Reject</button>
                ` : req.status === 'rejected' ? `
                    <button class="button reject" onclick="deleteRequest(${req.private_event_id})">Delete</button>
                ` : '<span>-</span>'}
            </td>
        </tr>`;
    });
    
    html += '</table>';
    document.getElementById('requestsTable').innerHTML = html;
}
let pendingAcceptanceEventId = null;

//respond request
function respondToRequest(eventId, status) {
    if (status === 'accepted') {
        pendingAcceptanceEventId = eventId;
        document.getElementById('bandDecisionText').value = '';
        document.getElementById('bandDecisionModal').classList.add('active');
    } else if (status === 'rejected') {
        submitRejectRequest(eventId);
    }
}
//submit accept request
function submitBandDecision() {
    if (!pendingAcceptanceEventId) return;
    const bandDecisionText = document.getElementById('bandDecisionText').value;
    
    fetch(`/band/request/${pendingAcceptanceEventId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'accepted', band_decision: bandDecisionText })
    })
    .then(r => r.json())
    .then(data => {
        alert('Request accepted successfully');
        closeBandDecisionModal();
        loadRequests();
        loadEvents();
        loadAvailability();
    })
    .catch(err =>{
        alert('Error accepting request');
    });
}
//submit reject request
function submitRejectRequest(eventId) {
    fetch(`/band/request/${eventId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'rejected' })
    })
    .then(r => r.json())
    .then(data => {
        alert('Request rejected successfully');
        loadRequests();
    })
    .catch(err =>{
        alert('Error rejecting request');
    });
}

function closeBandDecisionModal() {
    document.getElementById('bandDecisionModal').classList.remove('active');
    pendingAcceptanceEventId = null;
}
let bandEventValidatedLocation = null;
document.addEventListener('DOMContentLoaded', function() {
    ['eventCityInput', 'eventAddressInput'].forEach(fieldId => {
        const field = document.getElementById(fieldId);
        if (field) {
            field.addEventListener('input', function() {
                bandEventValidatedLocation = null;
                document.getElementById('band-event-address-message').textContent = '';
                document.getElementById('submitEventBtn').disabled = true;
            });
        }
    });
});

window.verifyBandEventAddress = async function() {
    const result = await verifyAddressGeneric(
        'eventCountryInput',
        'eventCityInput', 
        'eventAddressInput',
        'band-event-address-message',
        (location) => {
            bandEventValidatedLocation = location;
            document.getElementById('submitEventBtn').disabled = false;
        },
        () => {
            bandEventValidatedLocation = null;
            document.getElementById('submitEventBtn').disabled = true;
        }
    );
};
//create event
function submitCreateEvent() {
    const eventType = document.getElementById('eventTypeInput').value;
    const eventDate = document.getElementById('eventDateInput').value;
    const eventTime = document.getElementById('eventTimeInput').value;
    const city = document.getElementById('eventCityInput').value;
    const address = document.getElementById('eventAddressInput').value;
    const description = document.getElementById('eventDescriptionInput').value;
    const price = parseFloat(document.getElementById('eventPriceInput').value) || 0;
    
    if (!eventType || !eventDate || !eventTime || !city || !address) {
        alert('Please fill in all required fields');
        return;
    }
    
    if (!bandEventValidatedLocation) {
        alert('Please verify the address first');
        return;
    }
    const eventDateTime = eventDate + ' ' + eventTime + ':00';
    
    const data = {
        event_type: eventType,
        event_datetime: eventDateTime,
        event_description: description,
        event_city: city,
        event_address: address,
        event_lat: bandEventValidatedLocation.lat,
        event_lon: bandEventValidatedLocation.lon,
        participants_price: price
    };
    
    fetch('/band/event', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
    })
    .then(r => r.json())
    .then(res => {
        if (res.error) {
            alert('Error: ' + res.error);
        } else {
            alert('Event created successfully');
            document.getElementById('createEventForm').reset();
            document.getElementById('band-event-address-message').textContent = '';
            bandEventValidatedLocation = null;
            document.getElementById('submitEventBtn').disabled = true;
            // Reload data
            loadEvents();
            loadAvailability();
        }
    })
    .catch(err => {
        console.error('Error creating event:', err);
        alert('Error creating event');
    });
}

//delete request
function deleteRequest(eventId) {
    if (!confirm('Are you sure you want to delete this request?')) {
        return;
    }
    
    fetch(`/band/request/${eventId}`, {
        method: 'DELETE'
    })
    .then(r => r.json())
    .then(data => {
        alert('Request deleted successfully');
        loadRequests();
    })
    .catch(err => console.error('Error deleting request:', err));
}

let editEventValidatedLocation = null;
let currentEditEventId = null;
let originalEventData = null;

function openEditEventModal(eventId) {
    const event = confirmedEvents.find(e => e.public_event_id === eventId);
    if (!event) {
        alert('Event not found');
        return;
    }
    
    currentEditEventId = eventId;
    editEventValidatedLocation = null;
    //store the original 
    originalEventData = {
        event_type: event.event_type,
        city: event.city || event.event_city,
        address: event.address || event.event_address,
        description: event.description || event.event_description,
        price: event.participants_price,
        lat: event.event_lat,
        lon: event.event_lon,
        datetime: event.event_datetime
    };
    editEventValidatedLocation = {
        lat: event.event_lat,
        lon: event.event_lon
    };
    //parse date and time
    let dateStr = '', timeStr = '';
    const datetime = event.event_datetime || event.date_time || '';
    
    if (datetime) {
        const parts = datetime.replace('T', ' ').split(' ');
        dateStr = parts[0];
        timeStr = parts[1] ? parts[1].substring(0, 5) : '';
    }
    document.getElementById('editEventTypeInput').value = escapeHtml(event.event_type || '');
    document.getElementById('editEventCityInput').value = escapeHtml(event.city || event.event_city || '');
    document.getElementById('editEventDateInput').value = dateStr;
    document.getElementById('editEventTimeInput').value = timeStr;
    document.getElementById('editEventAddressInput').value = escapeHtml(event.address || event.event_address || '');
    document.getElementById('editEventPriceInput').value = event.participants_price !== null && event.participants_price !== undefined ? event.participants_price : 0;
    document.getElementById('editEventDescriptionInput').value = escapeHtml(event.description || event.event_description || '');
    document.getElementById('editEventIdInput').value = eventId;
    document.getElementById('edit-event-address-message').textContent = 'Original address';
    document.getElementById('edit-event-address-message').style.color = 'green';
    document.getElementById('editEventSubmitBtn').disabled = false;
    //changes to address fields
    ['editEventCityInput', 'editEventAddressInput'].forEach(fieldId => {
        const field = document.getElementById(fieldId);
        if (field) {
            field.addEventListener('input', function() {
                const currentCity = document.getElementById('editEventCityInput').value;
                const currentAddress = document.getElementById('editEventAddressInput').value;
                
                if (currentCity === originalEventData.city && currentAddress === originalEventData.address) {
                    editEventValidatedLocation = {
                        lat: originalEventData.lat,
                        lon: originalEventData.lon
                    };
                    document.getElementById('edit-event-address-message').textContent = 'verified address';
                    document.getElementById('edit-event-address-message').style.color = 'green';
                    document.getElementById('editEventSubmitBtn').disabled = false;
                } else {
                    editEventValidatedLocation = null;
                    document.getElementById('edit-event-address-message').textContent = 'Address changed. Please verify address.';
                    document.getElementById('edit-event-address-message').style.color = 'orange';
                    document.getElementById('editEventSubmitBtn').disabled = true;
                }
            });
        }
    });
    
    document.getElementById('editEventModal').classList.add('active');
}
function closeEditEventModal() {
    document.getElementById('editEventModal').classList.remove('active');
    currentEditEventId = null;
    editEventValidatedLocation = null;
}
//verify edit event address
window.verifyEditEventAddress = async function() {
    const result = await verifyAddressGeneric(
        'editEventCountryInput',
        'editEventCityInput',
        'editEventAddressInput',
        'edit-event-address-message',
        (location) => {
            editEventValidatedLocation = location;
            document.getElementById('editEventSubmitBtn').disabled = false;
        },
        () => {
            editEventValidatedLocation = null;
            document.getElementById('editEventSubmitBtn').disabled = true;
        }
    );
};

//submit edit event
function submitEditEvent() {
    const eventId = document.getElementById('editEventIdInput').value;
    const eventType = document.getElementById('editEventTypeInput').value;
    const eventDate = document.getElementById('editEventDateInput').value;
    const eventTime = document.getElementById('editEventTimeInput').value;
    const city = document.getElementById('editEventCityInput').value;
    const address = document.getElementById('editEventAddressInput').value;
    let description = document.getElementById('editEventDescriptionInput').value;
    let price = document.getElementById('editEventPriceInput').value;
    if (!description && originalEventData) {
        description = originalEventData.description || '';
    }
    if (price === '' && originalEventData) {
        price = originalEventData.price || 0;
    } else {
        price = parseFloat(price) || 0;
    }
    if (!eventType || !eventDate || !eventTime || !city || !address) {
        alert('Please fill in all required fields');
        return;
    }
    
    if (!editEventValidatedLocation) {
        alert('Please verify the address first');
        return;
    }
    const eventDateTime = eventDate + ' ' + eventTime + ':00';
    
    const data = {
        event_type: eventType,
        event_datetime: eventDateTime,
        event_description: description,
        event_city: city,
        event_address: address,
        event_lat: editEventValidatedLocation.lat,
        event_lon: editEventValidatedLocation.lon,
        participants_price: price
    };
    
    fetch(`/band/event/${eventId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
    })
    .then(r => r.json())
    .then(res => {
        if (res.error) {
            alert('Error: ' + res.error);
        } else {
            alert('Event updated successfully');
            closeEditEventModal();
            loadEvents();
            loadAvailability();
        }
    })
    .catch(err => {
        console.error('Error updating event:', err);
        alert('Error updating event');
    });
}

//delete public event
function deletePublicEvent(eventId) {
    if (!confirm('Are you sure you want to delete this event?')) {
        return;
    }
    
    fetch(`/band/event/${eventId}`, {
        method: 'DELETE'
    })
    .then(r => r.json())
    .then(data => {
        alert('Event deleted successfully');
        loadEvents();
        loadAvailability();
    })
    .catch(err => {
        console.error('Error deleting event:', err);
        alert('Error deleting event');
    });
}

//load accepted events
function loadEvents() {
    fetch('/band/events')
        .then(r => {
            if (!r.ok) throw new Error(`HTTP error! status: ${r.status}`);
            return r.json();
        })
        .then(data => {
            if (!Array.isArray(data)) {
                return;
            }
            confirmedEvents = data;
            displayEvents();
        })
        .catch(err => console.error('Error loading events:', err));
}

//show events
function displayEvents() {
    //if event name unavailable filter it out
    const noUnavailable = confirmedEvents.filter(e => e.event_type !== 'unavailable');
    const filtered = filterEventsByType(noUnavailable, document.querySelector('input[name="eventFilter"]:checked')?.value || 'all');
    
    if (filtered.length === 0) {
        document.getElementById('eventsTable').innerHTML = '<p>No confirmed events.</p>';
        return;
    }

    let html = '<table class="data-table"><tr><th>Event Type</th><th>Date & Time</th><th>Location</th><th>Type</th><th>Status</th><th>Actions</th></tr>';
    
    filtered.forEach(event => {
        const datetime = event.date_time || event.event_datetime;
        let dateTimeDisplay = 'N/A';
        
        if (datetime && typeof datetime === 'string') {
            dateTimeDisplay = datetime.replace('T', ' ');
        }
        
        const eventType = event.type || (event.private_event_id ? 'Private' : 'Public');
        const isPublicEvent = event.type === 'public' || event.public_event_id;
        
        let actionsHtml = '<span>-</span>';
        if (isPublicEvent) {
            const eventId = event.public_event_id;
            actionsHtml = `
                <button class="button" onclick="openEditEventModal(${eventId})">Edit</button>
                <button class="button reject" onclick="deletePublicEvent(${eventId})">Delete</button>
            `;
        }
        
        html += `<tr>
            <td>${escapeHtml(event.event_type)}</td>
            <td>${dateTimeDisplay}</td>
            <td>${escapeHtml(event.city)}</td>
            <td>${eventType}</td>
            <td>${escapeHtml(event.status || 'Scheduled')}</td>
            <td>${actionsHtml}</td>
        </tr>`;
    });
    
    html += '</table>';
    document.getElementById('eventsTable').innerHTML = html;
}

//load band availability
function loadAvailability() {
    fetch('/band/events')
        .then(r => r.json())
        .then(eventsData => {
            if (!Array.isArray(eventsData)) {
                console.error('Error loading events:', eventsData);
                eventsData = [];
            }
            
            bandAvailability = [];
            bookedDates = [];
            availabilityDates = []; //unavailable dates
            
            eventsData.forEach(e => {
                const datetime = e.event_datetime || e.date_time;
                if (!datetime) return;
                let dateString = '';
                if (typeof datetime === 'string') {
                    dateString = datetime.substring(0, 10);
                }
                
                if (!dateString || dateString.length !== 10) return;
                
                if (e.event_type === 'unavailable') {
                    availabilityDates.push(dateString);
                    bandAvailability.push({
                        date: dateString,
                        unavailable: 1,
                        reason: e.event_description || '',
                        public_event_id: e.event_id || e.public_event_id
                    });
                } else {
                    bookedDates.push(dateString);
                }
            });
            currentMonth = new Date().getMonth();
            currentYear = new Date().getFullYear();
            
            renderCalendarWithAvailability();
        })
        .catch(err => console.error('Error loading events:', err));
}

//render calendar with availability
function renderCalendarWithAvailability() {
    const calendarContainer = document.getElementById('availabilityTable');
    const monthNames = ["JANUARY", "FEBRUARY", "MARCH", "APRIL", "MAY", "JUNE",
                        "JULY", "AUGUST", "SEPTEMBER", "OCTOBER", "NOVEMBER", "DECEMBER"];
    const dayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    
    const firstDay = new Date(currentYear, currentMonth, 1).getDay();
    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    let html = `
        <div id="calendar">
            <div id="calendar_header">
                <i class="icon-chevron-left" onclick="bandPreviousMonth()">&#9664;</i>
                <h1>${monthNames[currentMonth]} ${currentYear}</h1>
                <i class="icon-chevron-right" onclick="bandNextMonth()">&#9654;</i>
            </div>
            <div id="calendar_weekdays">`;
    dayNames.forEach(day => {
        html += `<div>${day.substring(0, 3)}</div>`;
    });
    
    html += `</div><div id="calendar_content">`;

    for (let i = 0; i < firstDay; i++) {
        html += '<div class="blank"></div>';
    }
    for (let day = 1; day <= daysInMonth; day++) {
        const currentDate = new Date(currentYear, currentMonth, day);
        currentDate.setHours(0, 0, 0, 0);
        const year = currentDate.getFullYear();
        const month = String(currentDate.getMonth() + 1).padStart(2, '0');
        const dayStr = String(currentDate.getDate()).padStart(2, '0');
        const dateString = `${year}-${month}-${dayStr}`;
        
        let dateClass = '';
        let onclick = '';
        
        if (currentDate < today) {
            dateClass = 'past';
        } else if (bookedDates.includes(dateString)) {
            dateClass = 'busy';
        } else if (availabilityDates.includes(dateString)) {
            dateClass = 'unavailable';
            onclick = `onclick="selectAvailabilityDate('${dateString}', this)"`;
        } else {
            dateClass = 'available';
            onclick = `onclick="selectAvailabilityDate('${dateString}', this)"`;
        }
        
        html += `<div class="${dateClass}" ${onclick}>${day}</div>`;
    }
    
    const totalCells = firstDay + daysInMonth;
    const remainingCells = totalCells % 7 === 0 ? 0 : 7 - (totalCells % 7);
    for (let i = 0; i < remainingCells; i++) {
        html += '<div class="blank"></div>';
    }
    
    html += `</div></div>`;
    calendarContainer.innerHTML = html;
}
window.bandPreviousMonth = function() {
    currentMonth--;
    if (currentMonth < 0) {
        currentMonth = 11;
        currentYear--;
    }
    renderCalendarWithAvailability();
};

window.bandNextMonth = function() {
    currentMonth++;
    if (currentMonth > 11) {
        currentMonth = 0;
        currentYear++;
    }
    renderCalendarWithAvailability();
};
let selectedDateElement = null;

window.selectAvailabilityDate = function(dateString, clickedElement) {
    selectedDateElement = clickedElement;
    const existingAvail = bandAvailability.find(a => a.date === dateString);
    const [year, month, day] = dateString.split('-').map(Number);
    const date = new Date(year, month - 1, day);
    const dateDisplay = date.toLocaleDateString('en-US', { 
        weekday: 'long', 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
    });
    showDateOptionsMenu(dateString, dateDisplay, existingAvail, clickedElement);
};

function showDateOptionsMenu(dateString, dateDisplay, existingAvail, element) {
    const existingMenu = document.getElementById('dateOptionsMenu');
    if (existingMenu) {
        existingMenu.remove();
    }
    const menu = document.createElement('div');
    menu.id = 'dateOptionsMenu';
    menu.className = 'date-options-menu';
    
    let menuHTML = `<div class="date-options-header">${dateDisplay}</div>`;
    //create public event option
    menuHTML += `<button class="date-option-btn" onclick="openCreateEventForDate('${dateString}')">Create Public Event</button>`;
    
    if (existingAvail && existingAvail.unavailable) {
        menuHTML += `<button class="date-option-btn" onclick="closeDateOptionsMenu(); openAvailabilityModal('${dateString}', '${dateDisplay}', null)">Edit Unavailability</button>`;
    } else {
        menuHTML += `<button class="date-option-btn" onclick="closeDateOptionsMenu(); openAvailabilityModal('${dateString}', '${dateDisplay}', ${JSON.stringify(existingAvail)})">Mark Unavailable</button>`;
    }
    menuHTML += `<button class="date-option-btn cancel" onclick="closeDateOptionsMenu()">Cancel</button>`;
    
    menu.innerHTML = menuHTML;
    document.body.appendChild(menu);
    const rect = element.getBoundingClientRect();
    menu.style.top = (rect.top + window.scrollY - menu.offsetHeight) + 'px';
    menu.style.left = (rect.left + window.scrollX) + 'px';
}

function closeDateOptionsMenu() {
    const menu = document.getElementById('dateOptionsMenu');
    if (menu) {
        menu.remove();
    }
}
//create public event for date
function openCreateEventForDate(dateString) {
    closeDateOptionsMenu();
    const [year, month, day] = dateString.split('-').map(Number);
    document.getElementById('eventTypeInput').value = '';
    document.getElementById('eventDateInput').value = dateString;
    document.getElementById('eventTimeInput').value = '20:00';
    document.getElementById('eventCityInput').value = '';
    document.getElementById('eventAddressInput').value = '';
    document.getElementById('eventDescriptionInput').value = '';
    document.getElementById('eventPriceInput').value = '';
    document.getElementById('band-event-address-message').textContent = '';
    bandEventValidatedLocation = null;
    document.getElementById('submitEventBtn').disabled = true;
    document.getElementById('createEventForm').style.display = 'block';
    document.getElementById('createEventForm').scrollIntoView({ behavior: 'smooth' });
}

let selectedAvailabilityDate = null;
let isEditingUnavailable = false;
//open availability modal
window.openAvailabilityModal = function(dateString, dateDisplay, existingUnavailable) {
    selectedAvailabilityDate = dateString;
    document.getElementById('modalDateDisplay').textContent = dateDisplay;
    
    const modal = document.getElementById('availabilityModal');
    const markUnavailableSection = document.getElementById('markUnavailableSection');
    const editUnavailableSection = document.getElementById('editUnavailableSection');
    const saveBtn = document.getElementById('modalSaveBtn');
    
    if (existingUnavailable && (existingUnavailable.unavailable === 1 || existingUnavailable.unavailable === true)) {
        isEditingUnavailable = true;
        markUnavailableSection.style.display = 'none';
        editUnavailableSection.style.display = 'block';
        document.getElementById('modalEditReason').value = existingUnavailable.reason || '';
        saveBtn.textContent = 'Update Reason';
    } else {
        isEditingUnavailable = false;
        markUnavailableSection.style.display = 'block';
        editUnavailableSection.style.display = 'none';
        document.getElementById('modalReason').value = '';
        saveBtn.textContent = 'Mark as Unavailable';
    }
    
    modal.classList.add('active');
};

window.closeAvailabilityModal = function() {
    const modal = document.getElementById('availabilityModal');
    modal.classList.remove('active');
    selectedAvailabilityDate = null;
};

window.saveAvailabilityFromModal = function() {
    if (!selectedAvailabilityDate) return;
    
    const reason = isEditingUnavailable 
        ? document.getElementById('modalEditReason').value
        : document.getElementById('modalReason').value;
    const eventDateTime = selectedAvailabilityDate + ' 00:00:00';
    
    const data = {
        event_type: 'unavailable',
        event_datetime: eventDateTime,
        event_description: reason,
        event_city: '',
        event_address: '',
        event_lat: null,
        event_lon: null,
        participants_price: 0
    };
    
    fetch('/band/event', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
    })
    .then(r => r.json())
    .then(res => {
        if (res.error) {
            alert('Error: ' + res.error);
        } else {
            alert('Saved successfully');
            closeAvailabilityModal();
            loadAvailability();
        }
    })
    .catch(err => {
        alert('Error saving');
    });
};
//load messages
function loadMessages() {
    fetch('/band/messages')
        .then(r => r.json())
        .then(data => {
            if (!Array.isArray(data)) {
                console.error('Error loading messages:', data);
                return;
            }
            messages = data;
            displayMessages();
            loadBandToBeDoneEventsFromMessages(data);
        })
        .catch(err => console.error('Error loading messages:', err));
}

//show messages
function displayMessages() {
    if (messages.length === 0) {
        document.getElementById('messagesTable').innerHTML = '<p>No messages.</p>';
        return;
    }
    //group by private_event_id
    const groupedByEvent = {};
    messages.forEach(msg => {
        if (!groupedByEvent[msg.private_event_id]) {
            groupedByEvent[msg.private_event_id] = {
                event_type: msg.event_type,
                user_firstname: msg.user_firstname,
                messages: []
            };
        }
        groupedByEvent[msg.private_event_id].messages.push(msg);
    });
    let html = '';
    Object.keys(groupedByEvent).forEach(eventId => {
        const eventData = groupedByEvent[eventId];
        html += `<h4>${escapeHtml(eventData.event_type)} - ${escapeHtml(eventData.user_firstname || 'User')}</h4>`;
        html += '<table class="data-table"><tr><th>Sender</th><th>Message</th><th>Date</th></tr>';
        
        eventData.messages.forEach(msg => {
            const date = new Date(msg.date_time).toLocaleString();
            html += `<tr>
                <td>${escapeHtml(msg.sender)}</td>
                <td>${escapeHtml(msg.message)}</td>
                <td>${date}</td>
            </tr>`;
        });
        
        html += '</table><br>';
    });
    
    document.getElementById('messagesTable').innerHTML = html;
}

function loadBandToBeDoneEventsFromMessages(messagesData) {
    const eventsMap = new Map();
    messagesData.forEach(msg => {
        if (!eventsMap.has(msg.private_event_id)) {
            eventsMap.set(msg.private_event_id, {
                private_event_id: msg.private_event_id,
                event_type: msg.event_type,
                user_firstname: msg.user_firstname
            });
        }
    });
    
    const dropdown = document.getElementById('eventSelectDropdown');
    dropdown.innerHTML = '<option value="">-- Choose an event --</option>';
    
    eventsMap.forEach(e => {
        const option = document.createElement('option');
        option.value = JSON.stringify({ eventId: e.private_event_id, userName: e.user_firstname || 'User' });
        option.textContent = `${e.user_firstname || 'User'} - ${e.event_type}`;
        dropdown.appendChild(option);
    });
    
    if (eventsMap.size === 0) {
        document.getElementById('messageBandBtn').style.display = 'none';
    }
}


let selectedMessageEventId = null;
let selectedUserName = null;
window.selectEventFromDropdown = function() {
    const dropdown = document.getElementById('eventSelectDropdown');
    if (dropdown.value) {
        const data = JSON.parse(dropdown.value);
        selectedMessageEventId = data.eventId;
        selectedUserName = data.userName;
        document.getElementById('messageBandBtn').style.display = 'inline-block';
    } else {
        selectedMessageEventId = null;
        selectedUserName = null;
        document.getElementById('messageBandBtn').style.display = 'none';
        document.getElementById('messageForm').style.display = 'none';
    }
};

window.showMessageFormBand = function() {
    if (!selectedMessageEventId) {
        alert('Please select an event');
        return;
    }
    document.getElementById('selectedEventInfo').textContent = selectedUserName;
    document.getElementById('messageForm').style.display = 'block';
};

window.selectEventForMessage = function(eventId, userName) {
    selectedMessageEventId = eventId;
    document.getElementById('selectedEventInfo').textContent = userName;
    document.getElementById('messageForm').style.display = 'block';
};

//send message as band
window.sendBandMessage = function() {
    if (!selectedMessageEventId) {
        alert('Please select an event');
        return;
    }
    const message = document.getElementById('messageText').value.trim();
    if (!message) {
        alert('Please enter a message');
        return;
    }
    
    fetch('/band/sendMessage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ private_event_id: selectedMessageEventId, message: message })
    })
    .then(r => r.json())
    .then(res => {
        if (res.error) {
            alert('Error: ' + res.error);
        } else {
            alert('Message sent!');
            document.getElementById('messageText').value = '';
            document.getElementById('messageForm').style.display = 'none';
            loadMessages();
        }
    });
};

//reviews
function loadReviews() {
    fetch('/band/reviews')
        .then(r => {
            if (!r.ok) throw new Error(`HTTP error! status: ${r.status}`);
            return r.json();
        })
        .then(data => {
            if (!Array.isArray(data)) {
                console.error('Error loading reviews: data is not an array', data);
                return;
            }
            reviews = data;
            displayReviews();
        })
        .catch(err => console.error('Error loading reviews:', err));
}

//show reviews
function displayReviews() {
    if (reviews.length === 0) {
        document.getElementById('reviewsTable').innerHTML = '<p>No reviews yet.</p>';
        return;
    }

    let html = '<table class="data-table"><tr><th>From User</th><th>Rating</th><th>Review</th><th>Date</th></tr>';
    
    reviews.forEach(review => {
        const date = new Date(review.date_time).toLocaleString();
        const stars = '⭐'.repeat(review.rating);
        html += `<tr>
            <td>${escapeHtml(review.user_firstname || review.sender || 'N/A')}</td>
            <td>${stars}</td>
            <td>${escapeHtml(review.review)}</td>
            <td>${date}</td>
        </tr>`;
    });
    
    html += '</table>';
    document.getElementById('reviewsTable').innerHTML = html;
}
function filterEventsByType(items, type) {
    if (type === 'all') return items;
    if (type === 'public') return items.filter(e => e.type === 'public' || !e.type);
    if (type === 'private') return items.filter(e => e.type === 'private');
    return items;
}

function showSection(sectionName) {
    document.querySelectorAll('.admin-section').forEach(section => {
        section.classList.remove('active');
    });
    const section = document.getElementById(sectionName + '-section');
    if (section) {
        section.classList.add('active');
    }
    if (sectionName === 'analytics') {
        loadAnalytics();
    }
}
function logout() {
    fetch('/logout', { method: 'POST' })
        .then(() => window.location.href = 'index.html')
        .catch(err => console.error('Error logging out:', err));
}
//load analytics
function loadAnalytics() {
    if (!currentBand || !currentBand.band_id) {
        return;
    }
    fetch(`/band/${currentBand.band_id}/analytics`)
        .then(r => r.json())
        .then(data => {
            document.getElementById('dashboardTotalVisits').textContent = data.totalVisits || 0;
            document.getElementById('dashboardDistinctUsers').textContent = data.distinctRegisteredUsers || 0;
        })
        .catch(err => {
            console.error('Error loading analytics:', err);
            document.getElementById('dashboardTotalVisits').textContent = '0';
            document.getElementById('dashboardDistinctUsers').textContent = '0';
        });
}
