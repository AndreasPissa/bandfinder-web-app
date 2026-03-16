// Button to show/hide password
var toggleButtons = document.querySelectorAll('.toggle-password');
for (var i = 0; i < toggleButtons.length; i++) {
    toggleButtons[i].onclick = function() {
        var inputId = this.getAttribute('data-target');
        var input = document.getElementById(inputId);
        
        if (input.type === 'password') {
            input.type = 'text';
            this.textContent = 'Hide';
        } else {
            input.type = 'password';
            this.textContent = 'Show';
        }
    };
}

// Get password fields
var pass1 = document.getElementById('password');
if (!pass1) {
    pass1 = document.getElementById('band_password');
}
var pass2 = document.getElementById('second_password');
if (!pass2) {
    pass2 = document.getElementById('band_second_password');
}
var errorMsg = document.getElementById('password-error');
var strengthMsg = document.getElementById('strength-message');

// Function to check password strength
function checkPasswordStrength(password) {
    if (!password) {
        return null;
    }

    // Check for forbidden words
    var forbidden = ['band', 'music', 'mpanta', 'mousiki'];
    var lowerPassword = password.toLowerCase();
    
    for (var i = 0; i < forbidden.length; i++) {
        if (lowerPassword.indexOf(forbidden[i]) !== -1) {
            return 'forbidden';
        }
    }

    // Count the numbers
    var numberCount = 0;
    for (var i = 0; i < password.length; i++) {
        var char = password[i];
        if (char >= '0' && char <= '9') {
            numberCount++;
        }
    }
    var numberPercent = (numberCount / password.length) * 100;
    
    //Find the most frequent character
    var charCount = {};
    for (var i = 0; i < password.length; i++) {
        var char = password[i];
        if (charCount[char]) {
            charCount[char] = charCount[char] + 1;
        } else {
            charCount[char] = 1;
        }
    }
    
    var maxCount = 0;
    for (var char in charCount) {
        if (charCount[char] > maxCount) {
            maxCount = charCount[char];
        }
    }
    var maxCharPercent = (maxCount / password.length) * 100;
    
    // If over 40% numbers or over 50% same character, it's weak
    if (numberPercent >= 40 || maxCharPercent >= 50) {
        return 'weak';
    }

    // Check for requirements for strong password, at least one lower, one upper, one number, one symbol
    var hasLower = false;
    var hasUpper = false;
    var hasNumber = false;
    var hasSymbol = false;
    
    for (var i = 0; i < password.length; i++) {
        var char = password[i];
        if (char >= 'a' && char <= 'z') {
            hasLower = true;
        } else if (char >= 'A' && char <= 'Z') {
            hasUpper = true;
        } else if (char >= '0' && char <= '9') {
            hasNumber = true;
        } else {
            hasSymbol = true;
        }
    }
    
    if (hasLower && hasUpper && hasNumber && hasSymbol) {
        return 'strong';
    }
    
    // If else medium
    return 'medium';
}

// Function to display password strength message
function showStrength() {
    if (!pass1.value) {
        strengthMsg.style.display = 'none';
        return;
    }
    
    var strength = checkPasswordStrength(pass1.value);
    
    if (strength === 'forbidden') {
        strengthMsg.textContent = 'Password contains forbidden words';
        strengthMsg.className = 'strength-message weak';
        strengthMsg.style.display = 'block';
    } else if (strength === 'weak') {
        strengthMsg.textContent = 'Weak password';
        strengthMsg.className = 'strength-message weak';
        strengthMsg.style.display = 'block';
    } else if (strength === 'medium') {
        strengthMsg.textContent = 'Medium password';
        strengthMsg.className = 'strength-message medium';
        strengthMsg.style.display = 'block';
    } else if (strength === 'strong') {
        strengthMsg.textContent = 'Strong password';
        strengthMsg.className = 'strength-message strong';
        strengthMsg.style.display = 'block';
    }
}

// Function to check if passwords match
function checkPasswordsMatch() {
    if (!pass2.value) {
        errorMsg.style.display = 'none';
        return;
    }
    
    if (pass1.value !== pass2.value) {
        errorMsg.textContent = 'Passwords do not match';
        errorMsg.className = 'error-message error';
        errorMsg.style.display = 'block';
    } else {
        errorMsg.style.display = 'none';
    }
}

// Button to check password strength
var checkButtons = document.querySelectorAll('.check-strength');
for (var i = 0; i < checkButtons.length; i++) {
    checkButtons[i].onclick = showStrength;
}

// Check when password changes
if (pass1 && pass2 && errorMsg) {
    pass1.oninput = checkPasswordsMatch;
    pass2.oninput = checkPasswordsMatch;
    
    document.querySelector('form').onsubmit = function(e) {
        e.preventDefault();
        
        var strength = checkPasswordStrength(pass1.value);
        
        // Check if passwords match
        if (pass1.value !== pass2.value) {
            checkPasswordsMatch();
            pass2.focus();
            return false;
        }
        
        // Check if password is weak
        if (strength === 'weak' || strength === 'forbidden') {
            showStrength();
            pass1.focus();
            return false;
        }
        
        //Password validation passed
        return true;
    };
}
