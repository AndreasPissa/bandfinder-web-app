let allBands = [];
let filteredBands = [];
document.addEventListener('DOMContentLoaded', function() {
    loadBands();
});
//load bands 
function loadBands() {
    showLoading();

    fetch('/bands')
        .then(response => response.json())
        .then(bands => {
            if (Array.isArray(bands)) {
                allBands = bands;
                filteredBands = allBands;
                displayBands(filteredBands);
            } else {
                showEmptyState('Failed to load bands');
            }
        })
        .catch(error => {
            console.error('Error loading bands:', error);
            showEmptyState('Error loading bands. Please try again later.');
        });
}

//display bands in feed
function displayBands(bands) {
    const feed = document.getElementById('bandsFeed');
    const resultsCount = document.getElementById('resultsCount');

    if (!bands || bands.length === 0) {
        showEmptyState('No bands found matching your criteria');
        resultsCount.textContent = '0 bands found';
        return;
    }

    resultsCount.textContent = `${bands.length} band${bands.length !== 1 ? 's' : ''} found`;

    feed.innerHTML = bands.map(band => createBandCard(band)).join('');
}
//create band card html
function createBandCard(band) {
    const initial = band.band_name ? band.band_name.charAt(0).toUpperCase() : 'B';
    const description = band.band_description || 'No description available';
    const genre = band.music_genres || 'Various';
    const city = band.band_city || 'Location not specified';
    const yearFormed = band.foundedYear || '';

    return `
        <div class="band-card" onclick="viewBandProfile('${band.band_name}')">
            <div class="band-avatar">${initial}</div>
            <div class="band-content">
                <div class="band-name">${band.band_name}</div>
                <span class="band-genre">🎵 ${genre}</span>
                <div class="band-location">📍 ${city}</div>
                ${yearFormed ? `<div class="band-year">📅 Formed ${yearFormed}</div>` : ''}
                <div class="band-description">${description}</div>
            </div>
            <div class="band-footer">
                <button class="view-profile-btn" onclick="event.stopPropagation(); viewBandProfile('${band.band_name}')">
                    View Profile
                </button>
            </div>
        </div>
    `;
}
//apply filters based on user input
function applyFilters() {
    const genre = document.getElementById('filterGenre').value.toLowerCase();
    const city = document.getElementById('filterCity').value.toLowerCase().trim();
    const year = document.getElementById('filterYear').value;

    filteredBands = allBands.filter(band => {
        const bandGenre = (band.music_genres || '').toLowerCase();
        const bandCity = (band.band_city || '').toLowerCase();
        const bandYear = band.foundedYear || '';

        const genreMatch = !genre || bandGenre.includes(genre);
        const cityMatch = !city || bandCity.includes(city);
        const yearMatch = !year || bandYear.toString() === year;

        return genreMatch && cityMatch && yearMatch;
    });

    displayBands(filteredBands);
}
//clear all filters
function clearFilters() {
    document.getElementById('filterGenre').value = '';
    document.getElementById('filterCity').value = '';
    document.getElementById('filterYear').value = '';
    filteredBands = allBands;
    displayBands(filteredBands);
}
//search bands globally
function handleGlobalSearch() {
    const query = document.getElementById('globalSearch').value.toLowerCase().trim();
    if (!query) {
        filteredBands = allBands;
        displayBands(filteredBands);
        return;
    }
    filteredBands = allBands.filter(band => {
        const name = (band.band_name || '').toLowerCase();
        const genre = (band.music_genres || '').toLowerCase();
        const city = (band.band_city || '').toLowerCase();
        const description = (band.band_description || '').toLowerCase();

        return name.includes(query) || 
               genre.includes(query) || 
               city.includes(query) || 
               description.includes(query);
    });

    displayBands(filteredBands);
}


//AI Features
function handleNaturalLanguageSearch(event) {
    event.preventDefault();
    const prompt = document.getElementById('nlSearch').value;
    const textarea = document.getElementById('nlSearch');
    const responseBox = document.getElementById('nlSearchResponse');
    
    if (!prompt || prompt.trim() === '') {
        alert('Please enter a search query');
        return;
    }
    responseBox.style.display = 'block';
    responseBox.textContent = 'Searching database...';
    fetch('/bands')
        .then(res => res.json())
        .then(bands => {
            const bandsContext = bands.map(b => 
                `${b.band_name} - Genre: ${b.music_genres || 'N/A'}, City: ${b.band_city || 'N/A'}, Year: ${b.foundedYear || 'N/A'}`
            ).join('\n');
            
            const enhancedPrompt = `Based on this database of bands:\n${bandsContext}\n\nUser question: ${prompt}\n\nProvide a helpful answer about the bands that match the query.`;
            responseBox.textContent = 'AI is searching in bands database...';
            
            return fetch('/generate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ prompt: enhancedPrompt })
            });
        })
        .then(res => res.json())
        .then(data => {
            if(data.text) {
                responseBox.textContent = data.text;
                textarea.value = '';
            } else if(data.error) {
                responseBox.textContent = 'Error: ' + data.error;
            } else {
                responseBox.textContent = 'Unexpected response format';
            }
        })
        .catch(err => {
            responseBox.textContent = 'Request failed: ' + err.message;
        });
}


//AI music question
function handleMusicQuestion(event) {
    event.preventDefault();
    const prompt = document.getElementById('musicQuestion').value;
    const textarea = document.getElementById('musicQuestion');
    const responseBox = document.getElementById('musicQuestionResponse');
    
    if (!prompt || prompt.trim() === '') {
        alert('Please enter a question');
        return;
    }
    
    responseBox.style.display = 'block';
    responseBox.textContent = 'AI is thinking...';
    const enchancedPrompt = `You are a music expert and all your answers are accurate and detailed. Answer the following question:\n\n${prompt}`;
    fetch('/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: enchancedPrompt })
    })
    .then(res => res.json())
    .then(data => {
        if(data.text) {
            responseBox.textContent = data.text;
            textarea.value = '';
        } else if(data.error) {
            responseBox.textContent = 'Error: ' + data.error;
        } else {
            responseBox.textContent = 'Unexpected response format';
        }
    })
    .catch(err => {
        responseBox.textContent = 'Request failed: ' + err.message;
    });
}


//band profile redirection
function viewBandProfile(bandName) {
    window.location.href = `band-profile.html?name=${encodeURIComponent(bandName)}`;
}

function showLoading() {
    document.getElementById('bandsFeed').innerHTML = `
        <div class="loading-state">
            <h3>Loading bands...</h3>
            <p>Please wait</p>
        </div>
    `;
    document.getElementById('resultsCount').textContent = 'Loading...';
}
function showEmptyState(message) {
    document.getElementById('bandsFeed').innerHTML = `
        <div class="empty-state">
            <h3>${message}</h3>
        </div>
    `;
}