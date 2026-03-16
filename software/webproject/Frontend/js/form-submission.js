document.addEventListener('DOMContentLoaded', function() {
    var form = document.querySelector('form');
    if (!form) return;
    
    function showError(message) {
        var jsonOutput = document.getElementById('json-output');
        jsonOutput.innerHTML = '<h3 style="color: red;">Error</h3>' +
            '<p>' + message + '</p>';
        jsonOutput.style.display = 'block';
        jsonOutput.scrollIntoView({ behavior: 'smooth' });
    }
    
    //Function to check for duplicates
    function checkForDuplicates() {
        var usernameInput = document.getElementById('username') || document.getElementById('band_username');
        var emailInput = document.getElementById('email') || document.getElementById('band_email');
        var phoneInput = document.getElementById('phone') || document.getElementById('band_phone');
        
        if (usernameInput && usernameInput.style.borderColor === 'red') {
            showError('Username already taken');
            usernameInput.focus();
            return false;
        }
        
        if (emailInput && emailInput.style.borderColor === 'red') {
            showError('Email already taken');
            emailInput.focus();
            return false;
        }
        
        if (phoneInput && phoneInput.style.borderColor === 'red') {
            showError('Phone number already taken');
            phoneInput.focus();
            return false;
        }
        
        return true;
    }
    
    //original submit handler
    var originalOnSubmit = form.onsubmit;
    form.addEventListener('submit', async function(e) {
        e.preventDefault();
        if (!checkForDuplicates()) {
            return;
        }
        if (originalOnSubmit) {
            var passwordCheckPassed = originalOnSubmit.call(this, e);
            if (passwordCheckPassed === false) {
                return;
            }
        }
        
        // Collect form data
        var formData = {};
        var inputs = this.querySelectorAll('input, select');
        
        for (var i = 0; i < inputs.length; i++) {
            var input = inputs[i];
            if (input.type === 'radio') {
                if (input.checked) {
                    formData[input.name] = input.value;
                }
            } else if (input.name) {
                formData[input.name] = input.value;
            }
        }
        
        //Check if this is user or band form
        var isUser = formData.firstname !== undefined;
        var endpoint = isUser ? '/register/user' : '/register/band';
        
        try {
            const response = await fetch(endpoint, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(formData)
            });
            
            const result = await response.json();
            
            if (response.ok) {
                var jsonOutput = document.getElementById('json-output');
                jsonOutput.innerHTML = ''; 
                const h3 = document.createElement('h3');
                h3.style.color = 'green';
                h3.textContent = 'Registration successful!';
                const h4 = document.createElement('h4');
                h4.textContent = 'Your details:';
                const pre = document.createElement('pre');
                pre.textContent = JSON.stringify(result.data, null, 2);
                jsonOutput.appendChild(h3);
                jsonOutput.appendChild(h4);
                jsonOutput.appendChild(pre);
                jsonOutput.style.display = 'block';
                jsonOutput.scrollIntoView({ behavior: 'smooth' });
                setTimeout(function() {
                    window.location.reload();
                }, 3000);
            } else {
                var jsonOutput = document.getElementById('json-output');
                jsonOutput.innerHTML = '';
                const h3 = document.createElement('h3');
                h3.style.color = 'red';
                h3.textContent = 'Registration error!';
                const p = document.createElement('p');
                p.textContent = result.error || 'Unknown error';
                jsonOutput.appendChild(h3);
                jsonOutput.appendChild(p);
                jsonOutput.style.display = 'block';
                jsonOutput.scrollIntoView({ behavior: 'smooth' });
            }
        } catch (error) {
            var jsonOutput = document.getElementById('json-output');
            jsonOutput.innerHTML = '<h3 style="color: red;">Connection error!</h3>' +
                '<p>Please check that the server is running.</p>';
            jsonOutput.style.display = 'block';
            jsonOutput.scrollIntoView({ behavior: 'smooth' });
        }
    });
});
