let currentUser = null;
let bands = [];
let privateEvents = [];
let publicEvents = [];

//check login
fetch('/isLoggedIn')
    .then(r => {
        if (!r.ok) throw new Error();
        return r.json();
    })
    .then(user => {
        currentUser = user;
        document.getElementById('userInfo').textContent = 'Welcome, ' + escapeHtml(user.firstname);
        loadAll();
    })
    .catch(() => window.location.href = 'index.html');

//Load all data
function loadAll() {
    loadBands();
    loadPublicEvents();
    loadPrivateEvents();
    loadToBeDoneEvents();
    loadMessages();
}

//dropdown of bands
function loadBands() {
    fetch('/bands')
        .then(r => r.json())
        .then(data => {
            if (!Array.isArray(data)) {
                console.error('Error loading bands:', data);
                return;
            }
            bands = data;
            const bandSelect = document.getElementById('bandSelect');
            const reviewSelect = document.getElementById('reviewBandSelect');
            bands.forEach(b => {
                bandSelect.innerHTML += `<option value="${b.band_id}">${escapeHtml(b.band_name)}</option>`;
                reviewSelect.innerHTML += `<option value="${b.band_id}" data-bandname="${escapeHtml(b.band_name)}">${escapeHtml(b.band_name)}</option>`;
            });
        })
        .catch(err => console.error('Error loading bands:', err));
}

//public events loaded by distance
function loadPublicEvents() {
    fetch(`/user/publicEvents?lat=${currentUser.lat}&lon=${currentUser.lon}`)
        .then(r => r.json())
        .then(data => {
            if (Array.isArray(data)) {
                publicEvents = data;
                showPublicEvents(data);
            } else {
                console.error('Error loading public events:', data.error);
                showPublicEvents([]);
            }
        })
        .catch(err => {
            console.error('Error:', err);
            showPublicEvents([]);
        });
}

function showPublicEvents(list) {
    //filter out unavailable events
    const availableEvents = list.filter(e => e.event_type !== 'unavailable');
    
    let html = '<table><tr><th>Band</th><th>Type</th><th>Date</th><th>City</th><th>Address</th><th>Price</th><th>Distance</th></tr>';
    availableEvents.forEach(e => {
        html += `<tr>
            <td>${escapeHtml(e.band_name)}</td>
            <td>${escapeHtml(e.event_type)}</td>
            <td>${escapeHtml(new Date(e.event_datetime).toLocaleString())}</td>
            <td>${escapeHtml(e.event_city)}</td>
            <td>${escapeHtml(e.event_address)}</td>
            <td>€${escapeHtml(e.participants_price)}</td>
            <td>${e.distance ? e.distance.toFixed(2) + ' km' : '-'}</td>
        </tr>`;
    });
    document.getElementById('eventsTable').innerHTML = html + '</table>';
}

//private events loaded and filtered
function loadPrivateEvents() {
    fetch('/user/privateEvents')
        .then(r => r.json())
        .then(data => {
            if (Array.isArray(data)) {
                privateEvents = data;
                filterPrivate();
            } else {
                console.error('Error loading private events:', data.error);
                privateEvents = [];
                filterPrivate();
            }
        })
        .catch(err => {
            console.error('Error:', err);
            privateEvents = [];
            filterPrivate();
        });
}

window.filterPrivate = function() {
    const filter = document.querySelector('input[name="privateFilter"]:checked').value;
    let list = privateEvents;
    if (filter !== 'all') list = privateEvents.filter(e => e.status === filter);
    showPrivateEvents(list);
};

function showPrivateEvents(list) {
    let html = '<table><tr><th>Band</th><th>Type</th><th>Date</th><th>City</th><th>Price</th><th>Status</th><th>Band Decision</th><th>Actions</th></tr>';
    list.forEach(e => {
        let actions = '';
        if (e.status === 'rejected') {
            actions = `<button class="button reject" onclick="deleteRejectedEvent(${e.private_event_id})">Delete</button>`;
        } else if (e.status === 'to be done') {
            actions = `<button class="button" onclick="markEventAsDone(${e.private_event_id})">Mark as Done</button>`;
        }
        
        let displayStatus = e.status;
        
        html += `<tr>
            <td>${escapeHtml(e.band_name)}</td>
            <td>${escapeHtml(e.event_type)}</td>
            <td>${escapeHtml(new Date(e.event_datetime).toLocaleString())}</td>
            <td>${escapeHtml(e.event_city)}</td>
            <td>€${escapeHtml(e.price)}</td>
            <td>${escapeHtml(displayStatus)}</td>
            <td>${escapeHtml(e.band_decision)}</td>
            <td>${actions}</td>
        </tr>`;
    });
    document.getElementById('privateTable').innerHTML = html + '</table>';
}

//band availability with calendar
let busyDates = [];
let currentMonth = new Date().getMonth();
let currentYear = new Date().getFullYear();

window.loadBandAvailability = function() {
    const bandId = document.getElementById('bandSelect').value;
    if (!bandId) {
        document.getElementById('bandAvailability').style.display = 'none';
        return;
    }
    
    fetch(`/band/${bandId}/availability`)
        .then(r => r.json())
        .then(data => {
            document.getElementById('bandAvailability').style.display = 'block';
            //busy dates
            busyDates = data.map(e => {
                const d = new Date(e.event_datetime);
                return d.toISOString().split('T')[0];
            });
            currentMonth = new Date().getMonth();
            currentYear = new Date().getFullYear();
            renderCalendar();
        });
};

function renderCalendar() {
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
                <i class="icon-chevron-left" onclick="previousMonth()">&#9664;</i>
                <h1>${monthNames[currentMonth]} ${currentYear}</h1>
                <i class="icon-chevron-right" onclick="nextMonth()">&#9654;</i>
            </div>
            <div id="calendar_weekdays">`;

    dayNames.forEach(day => {
        html += `<div>${day.substring(0, 3)}</div>`;
    });
    
    html += `</div><div id="calendar_content">`;
    
    //empty cells before first day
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
        } else if (busyDates.includes(dateString)) {
            dateClass = 'busy';
        } else {
            dateClass = 'available';
            onclick = `onclick="selectDate('${dateString}', this)"`;
        }
        
        html += `<div class="${dateClass}" ${onclick}>${day}</div>`;
    }
    const totalCells = firstDay + daysInMonth;
    const remainingCells = totalCells % 7 === 0 ? 0 : 7 - (totalCells % 7);
    for (let i = 0; i < remainingCells; i++) {
        html += '<div class="blank"></div>';
    }
    
    html += `</div>
        </div>
        <div class="time-picker-container" id="timePicker">
            <div class="time-picker-header">Select Time for <span id="selectedDateDisplay"></span></div>
            <div class="time-picker-grid" id="timeSlots"></div>
        </div>`;
    calendarContainer.innerHTML = html;
}

window.previousMonth = function() {
    currentMonth--;
    if (currentMonth < 0) {
        currentMonth = 11;
        currentYear--;
    }
    renderCalendar();
};

window.nextMonth = function() {
    currentMonth++;
    if (currentMonth > 11) {
        currentMonth = 0;
        currentYear++;
    }
    renderCalendar();
};

let selectedDateString = null;

window.selectDate = function(dateString, clickedElement) {
    const timePicker = document.getElementById('timePicker');
    
    //if click same date, deselect
    if (selectedDateString === dateString && clickedElement.classList.contains('selected')) {
        selectedDateString = null;
        clickedElement.classList.remove('selected');
        timePicker.classList.remove('active');
        const dateInput = document.getElementById('reqDateTime');
        if (dateInput) {
            dateInput.value = '';
        }
        return;
    }
    
    selectedDateString = dateString;
    document.querySelectorAll('#calendar_content div.selected').forEach(el => {
        el.classList.remove('selected');
    });
    clickedElement.classList.add('selected');
    
    //time picker
    const dateDisplay = document.getElementById('selectedDateDisplay');
    const [year, month, day] = dateString.split('-').map(Number);
    const date = new Date(year, month - 1, day);
    
    dateDisplay.textContent = date.toLocaleDateString('en-US', { 
        weekday: 'long', 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
    });
    const timeSlots = document.getElementById('timeSlots');
    timeSlots.innerHTML = `
        <label class="time-picker-label">Select Time:</label>
        <input type="time" id="customTimeInput" class="custom-time-input" 
               onchange="selectCustomTime(this.value)">
    `;
    
    timePicker.classList.add('active');
};

window.selectCustomTime = function(timeString) {
    if (!timeString || !selectedDateString) return;
    
    const dateInput = document.getElementById('reqDateTime');
    if (dateInput) {
        dateInput.value = selectedDateString + 'T' + timeString;
    }
}
let validatedEventLocation = null;
window.verifyEventAddress = async function() {
    const result = await verifyAddressGeneric(
        'reqCountry',
        'reqCity', 
        'reqAddress',
        'address-verification-msg',
        (location) => {
            validatedEventLocation = location;
            document.getElementById('submitEventBtn').disabled = false;
        },
        () => {
            validatedEventLocation = null;
            document.getElementById('submitEventBtn').disabled = true;
        }
    );
};

//Submit private event request
window.submitRequest = function() {
    const bandId = document.getElementById('bandSelect').value;
    if (!bandId) {
        alert('Please select a band');
        return;
    }
    
    if (!validatedEventLocation) {
        alert('Please verify the address first');
        return;
    }
    
    const data = {
        band_id: bandId,
        event_type: document.getElementById('reqEventType').value,
        event_datetime: document.getElementById('reqDateTime').value,
        event_description: document.getElementById('reqDescription').value,
        event_city: document.getElementById('reqCity').value,
        event_address: document.getElementById('reqAddress').value,
        event_lat: validatedEventLocation.lat,
        event_lon: validatedEventLocation.lon
    };
    
    fetch('/user/requestPrivateEvent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
    })
    .then(r => r.json())
    .then(res => {
        if (res.error) {
            alert('Error: ' + res.error);
        } else {
            alert(`Request submitted successfully! Price: €${res.price}`);
            document.getElementById('requestForm').reset();
            document.getElementById('address-verification-msg').textContent = '';
            document.getElementById('submitEventBtn').disabled = true;
            validatedEventLocation = null;
        
            selectedDateString = null;
            document.querySelectorAll('#calendar_content div.selected').forEach(el => {
                el.classList.remove('selected');
            });
            const timePicker = document.getElementById('timePicker');
            if (timePicker) {
                timePicker.classList.remove('active');
            }
            
            loadPrivateEvents();
        }
    });
};

//load to-be-done events
function loadToBeDoneEvents() {
    fetch('/user/toBeDoneEvents')
        .then(r => r.json())
        .then(data => {
            if (!Array.isArray(data)) {
                console.error('Error loading to-be-done events:', data);
                return;
            }
            
            const dropdown = document.getElementById('eventSelectDropdown');
            dropdown.innerHTML = '<option value="">-- Choose an event --</option>';
            
            data.forEach(e => {
                const option = document.createElement('option');
                option.value = JSON.stringify({ eventId: e.private_event_id, bandName: e.band_name });
                option.textContent = `${e.band_name} - ${e.event_type} (${new Date(e.event_datetime).toLocaleString()})`;
                dropdown.appendChild(option);
            });
            
            if (data.length === 0) {
                document.getElementById('messageUserBtn').style.display = 'none';
            }
        })
        .catch(err => {
            console.error('Error:', err);
        });
}

let selectedEventId = null;
let selectedBandName = null;

window.selectEventFromDropdown = function() {
    const dropdown = document.getElementById('eventSelectDropdown');
    if (dropdown.value) {
        const data = JSON.parse(dropdown.value);
        selectedEventId = data.eventId;
        selectedBandName = data.bandName;
        document.getElementById('messageUserBtn').style.display = 'inline-block';
    } else {
        selectedEventId = null;
        selectedBandName = null;
        document.getElementById('messageUserBtn').style.display = 'none';
        document.getElementById('messageForm').style.display = 'none';
    }
};

window.showMessageFormUser = function() {
    if (!selectedEventId) {
        alert('Please select an event');
        return;
    }
    document.getElementById('selectedEventInfo').textContent = selectedBandName;
    document.getElementById('messageForm').style.display = 'block';
};

window.selectEvent = function(eventId, bandName) {
    selectedEventId = eventId;
    document.getElementById('selectedEventInfo').textContent = bandName;
    document.getElementById('messageForm').style.display = 'block';
};

//send message
window.sendMessage = function() {
    if (!selectedEventId) {
        alert('Please select an event first');
        return;
    }
    
    const message = document.getElementById('messageText').value;
    if (!message.trim()) {
        alert('Please write a message');
        return;
    }
    
    fetch('/user/sendMessage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ private_event_id: selectedEventId, message: message })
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

//load messages
function loadMessages() {
    fetch('/user/messages')
        .then(r => r.json())
        .then(data => {
            if (!Array.isArray(data)) {
                console.error('Error loading messages:', data);
                return;
            }
            displayMessages(data);
        })
        .catch(err => console.error('Error loading messages:', err));
}

//show messages
function displayMessages(messages) {
    if (messages.length === 0) {
        document.getElementById('messagesTable').innerHTML = '<p>No messages.</p>';
        return;
    }

    //group messages 
    const groupedByEvent = {};
    messages.forEach(msg => {
        if (!groupedByEvent[msg.private_event_id]) {
            groupedByEvent[msg.private_event_id] = {
                event_type: msg.event_type,
                band_name: msg.band_name,
                messages: []
            };
        }
        groupedByEvent[msg.private_event_id].messages.push(msg);
    });
    let html = '';
    Object.keys(groupedByEvent).forEach(eventId => {
        const eventData = groupedByEvent[eventId];
        html += `<h4>${escapeHtml(eventData.event_type)} - ${escapeHtml(eventData.band_name)}</h4>`;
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

//sumbit review
window.submitReview = function() {
    const bandSelect = document.getElementById('reviewBandSelect');
    const bandId = bandSelect.value;
    if (!bandId) {
        alert('Please select a band');
        return;
    }
    const bandName = bandSelect.options[bandSelect.selectedIndex].text;
    
    const review = document.getElementById('reviewText').value;
    if (!review.trim()) {
        alert('Please write a review');
        return;
    }
    
    const rating = document.getElementById('reviewRating').value;
    
    fetch('/review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            band_name: bandName,
            sender: currentUser.username,
            review: review,
            rating: rating
        })
    })
    .then(r => r.json())
    .then(res => {
        if (res.error) {
            alert('Error: ' + res.error);
        } else {
            alert('Review submitted! It will be visible after admin approval.');
            document.getElementById('reviewText').value = '';
        }
    });
};
//show sections
window.showSection = function(name) {
    ['events', 'private', 'request', 'messages', 'reviews'].forEach(s => {
        const el = document.getElementById(s + '-section');
        if (el) el.classList.toggle('active', s === name);
    });
};

//Mark event as done
window.markEventAsDone = function(eventId) {
    if (!confirm('Are you sure you?')) {
        return;
    }
    fetch(`/user/privateEvent/${eventId}/done`, {
        method: 'PUT'
    })
    .then(r => r.json())
    .then(res => {
        if (res.error) {
            alert('Error: ' + res.error);
        } else {
            alert('Event marked as done!');
            loadPrivateEvents();
        }
    })
    .catch(err => {
        alert('Error: ' + err.message);
    });
};

//Delete rejected event
window.deleteRejectedEvent = function(eventId) {
    if (!confirm('Are you sure?')) {
        return;
    }
    
    fetch(`/user/privateEvent/${eventId}`, {
        method: 'DELETE'
    })
    .then(r => r.json())
    .then(res => {
        if (res.error) {
            alert('Error: ' + res.error);
        } else {
            alert('Event deleted successfully!');
            loadPrivateEvents();
        }
    })
    .catch(err => {
        alert('Error: ' + err.message);
    });
};

//logout
window.logout = function() {
    fetch('/logout', { method: 'POST' }).then(() => window.location.href = 'index.html');
};
