let currentStep = 1;
let otpVerified = false;

// ==========================================
// ELEMENTS LOOKUP CACHE MAPPINGS
// ==========================================
const authGate = document.getElementById('auth-gate-section');
const wizardContainer = document.getElementById('wizard-container');
const btnGateAuth = document.getElementById('btn-gate-auth');
const btnNext = document.getElementById('btn-next');
const btnPrev = document.getElementById('btn-prev');

const fileInput = document.getElementById('file-input');
const fileList = document.getElementById('file-list');

const gateInitialOptions = document.getElementById('gate-initial-options');
const gateLoginFormBlock = document.getElementById('gate-login-form-block');

const btnGateRegister = document.getElementById('btn-gate-register');
const btnGateLoginView = document.getElementById('btn-gate-login-view');
const btnLoginBack = document.getElementById('btn-login-back');
const btnSubmitLogin = document.getElementById('btn-submit-login');
const linkWizardAlreadyApplied = document.getElementById('link-wizard-already-applied');

// NAVBAR ELEMENTS LOOKUP CACHE
const navBtnSignIn = document.getElementById('nav-btn-signin');
const navAccountDropdownWrapper = document.getElementById('nav-account-dropdown-wrapper');
const navAvatarTrigger = document.getElementById('nav-avatar-trigger');
const navProfileMiniCard = document.getElementById('nav-profile-mini-card');
const navBtnLogout = document.getElementById('nav-btn-logout');

// ==========================================
// NAVBAR DYNAMIC PROFILE CONTROL MODULE
// ==========================================
function updateNavbarState(studentData) {
    if (studentData) {
        // Logged In Status: Hide Sign In button, show avatar dropdown container
        if (navBtnSignIn) navBtnSignIn.style.display = 'none';
        if (navAccountDropdownWrapper) navAccountDropdownWrapper.style.display = 'flex';
        
        // Populate profile text nodes info parameters dynamically
        document.getElementById('nav-user-name').innerText = studentData.name;
        document.getElementById('nav-user-file-id').innerText = `File: ${studentData.app_id}`;
        document.getElementById('nav-user-gpa').innerText = studentData.grade;
    } else {
        // Logged Out Status: Revert navbar profile layout back to default state
        if (navBtnSignIn) navBtnSignIn.style.display = 'inline-flex';
        if (navAccountDropdownWrapper) navAccountDropdownWrapper.style.display = 'none';
        if (navProfileMiniCard) navProfileMiniCard.style.display = 'none';
    }
}

// Click Toggle behavior for Avatar Profile Dropdown Card
if (navAvatarTrigger) {
    navAvatarTrigger.addEventListener('click', (e) => {
        e.stopPropagation(); // Prevents document click body listener from executing instantly
        const isVisible = navProfileMiniCard.style.display === 'block';
        navProfileMiniCard.style.display = isVisible ? 'none' : 'block';
    });
}

// Close dropdown if clicked anywhere else on the document screen window area
document.addEventListener('click', () => {
    if (navProfileMiniCard) navProfileMiniCard.style.display = 'none';
});

// Prevent dropdown close actions when interacting directly inside the card profile block container
if (navProfileMiniCard) {
    navProfileMiniCard.addEventListener('click', (e) => e.stopPropagation());
}

// Handle Disconnect / Logout Action Button clicks
if (navBtnLogout) {
    navBtnLogout.addEventListener('click', () => {
        updateNavbarState(null); // Reset layout navbar changes
        
        // Hide dashboard/wizard and kick user right back to clean login landing section screen
        document.getElementById('dashboard-view').style.display = 'none';
        document.getElementById('wizard-container').style.display = 'none';
        
        if (authGate) {
            authGate.style.display = 'block';
            gateInitialOptions.style.display = 'block';
            gateLoginFormBlock.style.display = 'none';
        }
    });
}

// ==========================================
// FILE UPLOAD ATTACHMENT LISTENER
// ==========================================
if (fileInput) {
    fileInput.addEventListener('change', () => {
        if (fileInput.files.length > 0) {
            fileList.innerText = `📄 Ready for upload: ${fileInput.files[0].name}`;
            console.log("File attached successfully:", fileInput.files[0]);
        } else {
            fileList.innerText = "";
        }
    });
}

// ==========================================
// REGISTRATION WIZARD FLOW CONTROL WORKFLOWS
// ==========================================
if (btnGateAuth) {
    btnGateAuth.addEventListener('click', () => {
        authGate.style.display = 'none';
        wizardContainer.style.display = 'block';
        updateStepDisplay();
    });
}

// Main Step Validation & Async Dispatch Logic
btnNext.addEventListener('click', async () => {
    const csrfToken = document.querySelector('[name=csrfmiddlewaretoken]').value;

    if (currentStep === 1) {
        const cardId = document.getElementById('cardId').value;
        if (!cardId) return alert('Please supply a valid Identity card number.');

        const formData = new FormData();
        formData.append('card_id', cardId);

        try {
            const res = await fetch('api/verify-card/', {
                method: 'POST',
                headers: { 'X-CSRFToken': csrfToken },
                body: formData
            });
            const data = await res.json();
            
            if (res.ok) {
                document.getElementById('card-error-msg').style.display = 'none';
                goToNextStep();
            } else {
                showError('card-error-msg', data.message);
            }
        } catch (e) { 
            alert('Connection drop error.'); 
        }
    } 
    
    else if (currentStep === 2) {
        if (!otpVerified) {
            const email = document.getElementById('emailAddress').value;
            const password = document.getElementById('password').value;
            if (!email || !password) return alert('Email and security passphrase fields are required.');

            const formData = new FormData();
            formData.append('email', email);

            const res = await fetch('api/send-otp/', {
                method: 'POST',
                headers: { 'X-CSRFToken': csrfToken },
                body: formData
            });
            
            if (res.ok) {
                document.getElementById('otp-wrapper').style.display = 'block';
                btnNext.innerText = "Confirm Code Sequence";
                alert('A numerical code validation string has been simulated in your backend logs terminal.');
                otpVerified = "pending"; 
            }
            return;
        }
        
        if (otpVerified === "pending") {
            alert('Please submit the 6-digit email confirmation token before proceeding.');
            return;
        }

        goToNextStep();
    } 
    
    else if (currentStep === 3) {
        goToNextStep();
    } 
    
    else if (currentStep === 4) {
        const form = document.getElementById('master-app-form');
        const finalData = new FormData(form);
        
        // Append document binary if attached
        if (fileInput && fileInput.files.length > 0) {
            finalData.append('documents', fileInput.files[0]);
        }

        try {
            const res = await fetch('api/finalize/', {
                method: 'POST',
                headers: { 'X-CSRFToken': csrfToken }, 
                body: finalData
            });
            const responseData = await res.json();

            if (res.ok) {
                document.getElementById('dash-app-id').innerText = responseData.app_id;
                document.getElementById('dash-name').innerText = responseData.name;
                document.getElementById('dash-gpa').innerText = responseData.grade;
                document.getElementById('dash-c1').innerText = responseData.choice1;
                document.getElementById('dash-c2').innerText = responseData.choice2;
                
                // UPDATE NAVBAR ICON PROFILE INSTANTLY ON SUBMIT
                updateNavbarState(responseData);

                document.getElementById('wizard-container').style.display = 'none';
                document.getElementById('dashboard-view').style.display = 'block';
            } else {
                alert('Submission processing error: ' + responseData.message);
            }
        } catch (err) {
            alert('Communication breakdown error with backend server modules.');
        }
    }
});

// OTP validation logic string listener
document.getElementById('btn-verify-otp').addEventListener('click', async () => {
    const otp = document.getElementById('otpCode').value;
    const csrfToken = document.querySelector('[name=csrfmiddlewaretoken]').value;
    const formData = new FormData();
    formData.append('otp', otp);

    const res = await fetch('api/verify-otp/', {
        method: 'POST',
        headers: { 'X-CSRFToken': csrfToken },
        body: formData
    });

    if (res.ok) {
        otpVerified = true;
        document.getElementById('otp-error-msg').style.display = 'none';
        document.getElementById('otp-wrapper').style.background = 'rgba(34, 197, 94, 0.1)';
        btnNext.innerText = "Next Step";
        alert('Channel validation check verified successfully.');
    } else {
        showError('otp-error-msg', 'Token execution string verification mismatch.');
    }
});

// ==========================================
// INTERACTIVE NAVIGATION UTILITIES
// ==========================================
btnPrev.addEventListener('click', () => {
    if (currentStep > 1) {
        currentStep--;
        updateStepDisplay();
    }
});

function goToNextStep() {
    currentStep++;
    updateStepDisplay();
}

function showError(elementId, msg) {
    const el = document.getElementById(elementId);
    el.innerText = msg;
    el.style.display = 'block';
}

function updateStepDisplay() {
    document.querySelectorAll('.form-step-content').forEach(el => el.classList.remove('active'));
    document.querySelector(`.form-step-content[data-step="${currentStep}"]`).classList.add('active');

    document.querySelectorAll('.indicator-step').forEach(el => {
        const stepNum = parseInt(el.getAttribute('data-step'));
        if (stepNum <= currentStep) el.classList.add('active');
        else el.classList.remove('active');
    });

    btnPrev.style.display = currentStep === 1 ? 'none' : 'block';
    btnNext.innerText = currentStep === 4 ? 'Submit Final Application' : 'Next Step';
}

// ==========================================
// GATE SPLIT PATHWAY ROUTING TRIGGERS
// ==========================================
if (btnGateRegister) {
    btnGateRegister.addEventListener('click', (e) => {
        e.preventDefault();
        authGate.style.display = 'none';
        wizardContainer.style.display = 'block';
        updateStepDisplay(); 
    });
}

if (btnGateLoginView) {
    btnGateLoginView.addEventListener('click', () => {
        gateInitialOptions.style.display = 'none';
        gateLoginFormBlock.style.display = 'block';
    });
}

if (btnLoginBack) {
    btnLoginBack.addEventListener('click', () => {
        gateLoginFormBlock.style.display = 'none';
        gateInitialOptions.style.display = 'block';
        document.getElementById('login-error-msg').style.display = 'none';
    });
}

if (linkWizardAlreadyApplied) {
    linkWizardAlreadyApplied.addEventListener('click', (e) => {
        e.preventDefault();
        wizardContainer.style.display = 'none';
        if (authGate) {
            authGate.style.display = 'block';
            gateInitialOptions.style.display = 'none';
            gateLoginFormBlock.style.display = 'block';
        }
    });
}

// AJAX ACTION: Process returning applicant logins
if (btnSubmitLogin) {
    btnSubmitLogin.addEventListener('click', async () => {
        const cardId = document.getElementById('loginCardId').value.trim();
        const password = document.getElementById('loginPassword').value.trim();
        const errorMsg = document.getElementById('login-error-msg');
        const csrfToken = document.querySelector('[name=csrfmiddlewaretoken]').value;

        if (!cardId || !password) {
            errorMsg.innerText = "Please fill in all security fields.";
            errorMsg.style.display = "block";
            return;
        }

        const loginData = new FormData();
        loginData.append('card_id', cardId);
        loginData.append('password', password);

        try {
            const res = await fetch('api/login-checkpoint/', {
                method: 'POST',
                headers: { 'X-CSRFToken': csrfToken },
                body: loginData
            });
            const responseData = await res.json();

            if (res.ok) {
                document.getElementById('dash-app-id').innerText = responseData.app_id;
                document.getElementById('dash-name').innerText = responseData.name;
                document.getElementById('dash-gpa').innerText = responseData.grade;
                document.getElementById('dash-c1').innerText = responseData.choice1;
                document.getElementById('dash-c2').innerText = responseData.choice2;

                // UPDATE NAVBAR ICON PROFILE INSTANTLY ON LOGIN SUCCESS
                updateNavbarState(responseData);

                if (authGate) authGate.style.display = 'none';
                document.getElementById('dashboard-view').style.display = 'block';
            } else {
                errorMsg.innerText = responseData.message;
                errorMsg.style.display = "block";
            }
        } catch (err) {
            errorMsg.innerText = "Server communication failure.";
            errorMsg.style.display = "block";
        }
    });
}
document.addEventListener("DOMContentLoaded", () => {
    const currentPath = window.location.pathname;
    const navLinks = document.querySelectorAll(".nav-links a");

    navLinks.forEach(link => {
        // Get the structural href value matching your internal router endpoints
        const linkPath = link.getAttribute("href");

        // Check if the current page match pattern coordinates with the href destination string
        if (currentPath === linkPath || (linkPath !== '/' && currentPath.includes(linkPath))) {
            link.classList.add("active");
        } else {
            link.classList.remove("active");
        }
    });
});