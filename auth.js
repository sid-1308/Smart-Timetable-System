function adminLogin() {
    const email = document.getElementById('adminEmail').value;
    const password = document.getElementById('adminPassword').value;
    const errorDiv = document.getElementById('loginError');
    
    errorDiv.style.display = 'none';
    
    if (!email || !password) {
        showError(errorDiv, 'Please enter both email and password');
        return;
    }
    
    const btn = event.target;
    btn.textContent = 'Logging in...';
    btn.disabled = true;
    
    auth.signInWithEmailAndPassword(email, password)
        .then((userCredential) => {
            const user = userCredential.user;
            console.log('Logged in as:', user.email);
            
            sessionStorage.setItem('adminEmail', user.email);
            sessionStorage.setItem('adminUid', user.uid);
            
            const displayName = user.email.split('@')[0];
            document.getElementById('adminNameDisplay').textContent = displayName;
            
            showPage('admin');
            document.getElementById('dashboardView').style.display = 'block';
            document.getElementById('timetableCreationView').style.display = 'none';
            
            document.getElementById('adminEmail').value = '';
            document.getElementById('adminPassword').value = '';
            
            alert('Login Successful! Welcome, Admin!');
        })
        .catch((error) => {
            console.error('Login error:', error);
            
            let errorMessage = 'Login failed. Please try again.';
            
            switch(error.code) {
                case 'auth/user-not-found':
                    errorMessage = 'No user found with this email. Please check or create an account in Firebase Console.';
                    break;
                case 'auth/wrong-password':
                    errorMessage = 'Incorrect password. Please try again.';
                    break;
                case 'auth/invalid-email':
                    errorMessage = 'Invalid email format.';
                    break;
                case 'auth/too-many-requests':
                    errorMessage = 'Too many failed attempts. Please try again later.';
                    break;
                default:
                    errorMessage = error.message;
            }
            
            showError(errorDiv, errorMessage);
        })
        .finally(() => {
            btn.textContent = 'Login';
            btn.disabled = false;
        });
}

function logout() {
    auth.signOut()
        .then(() => {
            console.log('Logged out successfully');
            
            sessionStorage.clear();
            
            showPage('login');
            
            resetAllForms();
            
            alert('Logged out successfully!');
        })
        .catch((error) => {
            console.error('Logout error:', error);
            alert('Error logging out: ' + error.message);
        });
}

auth.onAuthStateChanged((user) => {
    if (user) {
        console.log('User is logged in:', user.email);
    } else {
        console.log('No user logged in');
    }
});

function showError(element, message) {
    element.textContent = message;
    element.style.display = 'block';
}

function resetAllForms() {
    prioritySubjects = [];
    normalSubjects = [];
    generatedTimetableData = null;
    selectedDepartment = '';
    
    document.getElementById('priorityList').innerHTML = '';
    document.getElementById('normalList').innerHTML = '';
    
    currentStep = 1;
    for (let i = 1; i <= 6; i++) {
        document.getElementById(`step${i}-content`).style.display = i === 1 ? 'block' : 'none';
        document.getElementById(`step-${i}`).classList.remove('active', 'completed');
    }
    document.getElementById('step-1').classList.add('active');
}