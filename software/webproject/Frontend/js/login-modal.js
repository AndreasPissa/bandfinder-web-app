function openLoginModal() {
  const modal = document.getElementById('loginModalOverlay');
  modal.classList.add('active');
}

function closeLoginModal() {
  const modal = document.getElementById('loginModalOverlay');
  modal.classList.remove('active');
  resetLoginForm();
}

function resetLoginForm() {
  document.getElementById('loginModalForm').reset();
  document.getElementById('loginError').classList.remove('show');
  document.getElementById('userType').checked = true;
}

function submitLogin(event) {
  if (event) event.preventDefault();
  const username = document.getElementById('modalUsername').value;
  const password = document.getElementById('modalPassword').value;
  const loginType = document.querySelector('input[name="loginType"]:checked').value;
  
  if (!username || !password) {
    showLoginError('Please fill in all fields');
    return;
  }
  const submitBtn = document.querySelector('.login-button');
  const originalText = submitBtn.textContent;
  submitBtn.textContent = 'Logging in...';
  submitBtn.disabled = true;
  const endpoint = loginType === 'user' ? '/users/details' : '/bands/details';
  
  const xhr = new XMLHttpRequest();
  xhr.onload = function() {
    submitBtn.textContent = originalText;
    submitBtn.disabled = false;
    
    if (xhr.readyState === 4 && xhr.status === 200) {
      const response = JSON.parse(xhr.responseText);
      
      closeLoginModal();
      setTimeout(() => {
        if (loginType === 'user') {
          window.location.href = "/index.html";
        } else {
          window.location.href = "/bandDashboard.html";
        }
      }, 800);
    } else if (xhr.status === 403) {
      showLoginError('Invalid credentials. Please try again.');
    } else {
      showLoginError('Login failed. Please try again.');
    }
  };
  
  xhr.onerror = function() {
    submitBtn.textContent = originalText;
    submitBtn.disabled = false;
    showLoginError('Network error. Please try again.');
  };
  
  const data = { username, password };
  xhr.open('POST', endpoint);
  xhr.setRequestHeader('Content-type', 'application/json');
  xhr.send(JSON.stringify(data));
}

function showLoginError(message) {
  const errorDiv = document.getElementById('loginError');
  errorDiv.textContent = message;
  errorDiv.classList.add('show');
  setTimeout(() => {
    errorDiv.classList.remove('show');
  }, 5000);
}
document.addEventListener('DOMContentLoaded', function() {
  const passwordInput = document.getElementById('modalPassword');
  if (passwordInput) {
    passwordInput.addEventListener('keypress', function(event) {
      if (event.key === 'Enter') {
        submitLogin();
      }
    });
  }
});
async function loadLoginModal() {
    try {
        const response = await fetch('login-modal.html');
        if (!response.ok) {
            throw new Error('Failed to load login modal');
        }
        const html = await response.text();
        const temp = document.createElement('div');
        temp.innerHTML = html;
        document.body.appendChild(temp.firstElementChild);
        
    } catch (error) {
        console.error('Error loading login modal:', error);
    }
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', loadLoginModal);
} else {
    loadLoginModal();
}

