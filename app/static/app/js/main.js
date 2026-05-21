document.addEventListener("DOMContentLoaded", () => {
    let currentStep = 1;
    let otpVerified = false; // States: false, "pending", "failed", true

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
    
    // THE ALREADY APPLIED ROUTING ELEMENT
    const linkWizardAlreadyApplied = document.getElementById('link-wizard-already-applied');

    // NAVBAR ELEMENTS LOOKUP CACHE
    const navBtnSignIn = document.getElementById('nav-btn-signin');
    const navAccountDropdownWrapper = document.getElementById('nav-account-dropdown-wrapper');
    const navAvatarTrigger = document.getElementById('nav-avatar-trigger');
    const navProfileMiniCard = document.getElementById('nav-profile-mini-card');
    const navBtnLogout = document.getElementById('nav-btn-logout');

    // ==========================================
    // NAVBAR PATH ACTIVE HIGHLIGHT MODULE
    // ==========================================
    const currentPath = window.location.pathname;
    const navLinks = document.querySelectorAll(".nav-links a");

    navLinks.forEach(link => {
        const linkPath = link.getAttribute("href");
        if (currentPath === linkPath || (linkPath !== '/' && currentPath.includes(linkPath))) {
            link.classList.add("active");
        } else {
            link.classList.remove("active");
        }
    });

   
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

    // ==========================================
    // ✅ SESSION RESTORE ON PAGE LOAD
    // ==========================================
    const savedSession = localStorage.getItem('student_session');
    if (savedSession) {
        try {
            const s = JSON.parse(savedSession);

            const dashAppId = document.getElementById('dash-app-id');
            const dashName = document.getElementById('dash-name');
            const dashGpa = document.getElementById('dash-gpa');
            const dashC1 = document.getElementById('dash-c1');
            const dashC2 = document.getElementById('dash-c2');
            const dashView = document.getElementById('dashboard-view');

            if (dashAppId) dashAppId.innerText = s.app_id;
            if (dashName) dashName.innerText = s.name;
            if (dashGpa) dashGpa.innerText = s.grade;
            if (dashC1) dashC1.innerText = s.choice1;
            if (dashC2) dashC2.innerText = s.choice2;

            updateNavbarState(s);

            if (authGate) authGate.style.display = 'none';
            if (wizardContainer) wizardContainer.style.display = 'none';
            if (dashView) dashView.style.display = 'block';
        } catch (e) {
            // Corrupted session data — clear it and start fresh
            localStorage.removeItem('student_session');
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
            // ✅ CLEAR localStorage session on logout
            localStorage.removeItem('student_session');
            fetch('/api/logout/'); // Clears Django server-side session too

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
            } else {
                fileList.innerText = "";
            }
        });
    }

    // ==========================================
    // REGISTRATION WIZARD FLOW CONTROL MODULE
    // ==========================================
    if (btnGateAuth) {
        btnGateAuth.addEventListener('click', () => {
            authGate.style.display = 'none';
            wizardContainer.style.display = 'block';
            updateStepDisplay();
        });
    }

    function showError(elementId, msg) {
        const el = document.getElementById(elementId);
        if (el) {
            el.innerText = msg;
            el.style.display = 'block';
        }
    }

    if (btnNext) {
        btnNext.addEventListener('click', async () => {
            const tokenEl = document.querySelector('[name=csrfmiddlewaretoken]');
            const csrfToken = tokenEl ? tokenEl.value : '';

            // STEP 1: CARD ID VERIFICATION Check
            if (currentStep === 1) {
                const cardId = document.getElementById('cardId').value.trim();
                
                if (!cardId) {
                    showError('card-error-msg', 'Please enter a Card ID.');
                    return;
                }

                const formData = new FormData();
                formData.append('card_id', cardId);

                try {
                    const res = await fetch('/api/verify-card/', {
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
                    alert('Server connection error.'); 
                }
            } 
            // STEP 2: CREDENTIALS SETUP & OTP DISPATCH (OPTIMIZED)
            else if (currentStep === 2) {
                // Sent if completely clean or if a previous verification attempt failed
                if (!otpVerified || otpVerified === "failed") {
                    const email = document.getElementById('emailAddress').value.trim();
                    const password = document.getElementById('password').value;
                    if (!email || !password) return alert('Email and password fields are required.');

                    const formData = new FormData();
                    formData.append('email', email);

                    const res = await fetch('/api/send-otp/', {
                        method: 'POST',
                        headers: { 'X-CSRFToken': csrfToken },
                        body: formData
                    });
                    
                    if (res.ok) {
                        document.getElementById('otp-wrapper').style.display = 'block';
                        btnNext.innerText = "Confirm Code Sequence";
                        otpVerified = "pending"; 
                    } else {
                        alert('Backend failed to send out tracking token.');
                    }
                    return; // Prevent fallthrough so the user can interact with the form fields
                }
                
                // Block progression if the verification action was not executed
                if (otpVerified === "pending") {
                    alert('Please enter your code and click the "Verify OTP" button before proceeding.');
                    return;
                }
                
                // If code state matches true, safely clear step
                if (otpVerified === true) {
                    goToNextStep();
                }
            } 
            // STEP 3: ACADEMIC TRACK DISPATCH
            else if (currentStep === 3) {
                goToNextStep();
            } 
            // STEP 4: DOCUMENTS UPLOAD & FINALIZATION
            else if (currentStep === 4) {
                const form = document.getElementById('master-app-form');
                const finalData = new FormData(form);

                if (fileInput && fileInput.files.length > 0) {
                    finalData.append('documents', fileInput.files[0]);
                }

                try {
                    const res = await fetch('/api/finalize/', {
                        method: 'POST',
                        headers: { 'X-CSRFToken': csrfToken }, 
                        body: finalData
                    });
                    const responseData = await res.json();

                    if (res.ok) {
                        // ✅ SAVE SESSION TO localStorage after finalization
                        localStorage.setItem('student_session', JSON.stringify({
                            name: responseData.full_name || responseData.name,
                            grade: responseData.grade,
                            app_id: responseData.card_id || responseData.app_id,
                            choice1: responseData.choice1 || 'Assigned',
                            choice2: responseData.choice2 || 'Assigned',
                        }));

                        document.getElementById('dash-app-id').innerText = responseData.card_id || responseData.app_id;
                        document.getElementById('dash-name').innerText = responseData.full_name || responseData.name;
                        document.getElementById('dash-gpa').innerText = responseData.grade;
                        document.getElementById('dash-c1').innerText = responseData.choice1 || 'Assigned';
                        document.getElementById('dash-c2').innerText = responseData.choice2 || 'Assigned';
                        
                        updateNavbarState(responseData);

                        document.getElementById('wizard-container').style.display = 'none';
                        document.getElementById('dashboard-view').style.display = 'block';
                    } else {
                        alert('Error: ' + responseData.message);
                    }
                } catch (err) {
                    alert('Failed to submit application.');
                }
            }
        });
    }

    // VERIFY BUTTON MODULE FIXED TRIGGER MATCH
    const btnVerifyOtp = document.getElementById('btn-verify-otp');
    if (btnVerifyOtp) {
        btnVerifyOtp.addEventListener('click', async () => {
            const otp = document.getElementById('otpCode').value.trim();
            const csrfToken = document.querySelector('[name=csrfmiddlewaretoken]').value;
            
            if(!otp) {
                showError('otp-error-msg', 'Please fill in the token code first.');
                return;
            }

            const formData = new FormData();
            formData.append('otp', otp);

            // Added dynamic root absolute layout slash tracking path
            const res = await fetch('/api/verify-otp/', {
                method: 'POST',
                headers: { 'X-CSRFToken': csrfToken },
                body: formData
            });

            if (res.ok) {
                otpVerified = true; // Changes state to true to completely unlock step progression!
                document.getElementById('otp-error-msg').style.display = 'none';
                document.getElementById('otp-wrapper').style.background = 'rgba(34, 197, 94, 0.1)';
                btnNext.innerText = "Next Step";
            } else {
                otpVerified = "failed"; // Unlocks the fallback route so the user can try again!
                showError('otp-error-msg', 'Incorrect OTP code.');
            }
        });
    }

    if (btnPrev) {
        btnPrev.addEventListener('click', () => {
            if (currentStep > 1) {
                currentStep--;
                updateStepDisplay();
            }
        });
    }

    function goToNextStep() {
        currentStep++;
        updateStepDisplay();
    }

    function updateStepDisplay() {
        document.querySelectorAll('.form-step-content').forEach(el => el.classList.remove('active'));
        const activeStepContent = document.querySelector(`.form-step-content[data-step="${currentStep}"]`);
        if (activeStepContent) activeStepContent.classList.add('active');

        document.querySelectorAll('.indicator-step').forEach(el => {
            const stepNum = parseInt(el.getAttribute('data-step'));
            if (stepNum <= currentStep) el.classList.add('active');
            else el.classList.remove('active');
        });

        if (btnPrev) btnPrev.style.display = currentStep === 1 ? 'none' : 'block';
        if (btnNext) btnNext.innerText = currentStep === 4 ? 'Submit Final Application' : 'Next Step';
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
        });
    }

    // ------------------------------------------
    // THE "ALREADY APPLIED" ROUTER INTERCEPTOR
    // ------------------------------------------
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

    if (btnSubmitLogin) {
        btnSubmitLogin.addEventListener('click', async () => {
            const cardId = document.getElementById('loginCardId').value.trim();
            const password = document.getElementById('loginPassword').value.trim();
            const errorMsg = document.getElementById('login-error-msg');
            const csrfToken = document.querySelector('[name=csrfmiddlewaretoken]').value;

            if (!cardId || !password) {
                errorMsg.innerText = "Please fill in all fields.";
                errorMsg.style.display = "block";
                return;
            }

            const loginData = new FormData();
            loginData.append('card_id', cardId);
            loginData.append('password', password);

            try {
                const res = await fetch('/api/login-checkpoint/', {
                    method: 'POST',
                    headers: { 'X-CSRFToken': csrfToken },
                    body: loginData
                });
                const responseData = await res.json();

                if (res.ok) {
                    // ✅ SAVE SESSION TO localStorage after login
                    localStorage.setItem('student_session', JSON.stringify({
                        name: responseData.full_name || responseData.name,
                        grade: responseData.grade,
                        app_id: responseData.card_id || responseData.app_id,
                        choice1: responseData.choice1 || 'Assigned',
                        choice2: responseData.choice2 || 'Assigned',
                    }));

                    document.getElementById('dash-app-id').innerText = responseData.card_id || responseData.app_id;
                    document.getElementById('dash-name').innerText = responseData.full_name || responseData.name;
                    document.getElementById('dash-gpa').innerText = responseData.grade;
                    document.getElementById('dash-c1').innerText = responseData.choice1 || 'Assigned';
                    document.getElementById('dash-c2').innerText = responseData.choice2 || 'Assigned';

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

    // ==========================================
    // ORIENTA AI WORKSPACE ENGINE MODULE
    // ==========================================
    const chatInput = document.querySelector(".orienta-input");
    const sendBtn = document.querySelector(".orienta-send-btn");
    const messagesContainer = document.getElementById("chat-messages");
    const charCount = document.querySelector(".char-count");
    const tags = document.querySelectorAll(".orienta-tag");
    const promptCards = document.querySelectorAll(".prompt-card");

    if (chatInput && messagesContainer) {
        
        chatInput.addEventListener("input", () => {
            const currentLength = chatInput.value.length;
            if (charCount) charCount.textContent = `${currentLength}/600`;
        });

        async function handleSendMessage(text) {
            const messageText = text.trim();
            if (!messageText) return;

            const userBubble = `
                <div class="message user-message" style="align-self: flex-end; display: flex; gap: 16px; flex-direction: row-reverse; margin-bottom: 16px; width: 100%;">
                    <div class="message-content" style="background: #82A76C; color: white; padding: 12px 16px; border-radius: 16px; max-width: 75%; box-shadow: 0 2px 4px rgba(0,0,0,0.05); font-size: 0.95rem; margin-left: auto;">
                        <p style="margin: 0;">${messageText}</p>
                    </div>
                </div>`;
            messagesContainer.insertAdjacentHTML("beforeend", userBubble);
            
            chatInput.value = "";
            if (charCount) charCount.textContent = "0/600";
            messagesContainer.scrollTop = messagesContainer.scrollHeight;

            try {
                const tokenEl = document.querySelector('[name=csrfmiddlewaretoken]');
                const csrfToken = tokenEl ? tokenEl.value : '';

                const response = await fetch("/orientation/api/", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/x-www-form-urlencoded",
                        "X-CSRFToken": csrfToken
                    },
                    body: new URLSearchParams({ 'user_message': messageText })
                });

                const data = await response.json();

                const aiBubble = `
                    <div class="message ai-message" style="align-self: flex-start; display: flex; gap: 16px; margin-bottom: 16px; width: 100%;">
                        <div class="message-avatar" style="background: #f1f5f9; width: 36px; height: 36px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 1.1rem; flex-shrink: 0; box-shadow: 0 2px 4px rgba(0,0,0,0.05);">🤖</div>
                        <div class="message-content" style="background: #f1f5f9; color: #1e293b; padding: 12px 16px; border-radius: 16px; max-width: 75%; box-shadow: 0 2px 4px rgba(0,0,0,0.05); font-size: 0.95rem; line-height: 1.6;">
                            <p style="margin: 0;">${data.reply}</p>
                        </div>
                    </div>`;
                messagesContainer.insertAdjacentHTML("beforeend", aiBubble);
                messagesContainer.scrollTop = messagesContainer.scrollHeight;

            } catch (error) {
                console.error("AI Error:", error);
            }
        }

        if (sendBtn) {
            sendBtn.addEventListener("click", () => {
                handleSendMessage(chatInput.value);
            });
        }

        chatInput.addEventListener("keydown", (e) => {
            if (e.key === "Enter") {
                e.preventDefault();
                handleSendMessage(chatInput.value);
            }
        });

        tags.forEach(tag => {
            tag.style.cursor = "pointer";
            tag.addEventListener("click", () => {
                chatInput.value = `Tell me about ${tag.textContent.trim()}`;
                chatInput.focus();
                const currentLength = chatInput.value.length;
                if (charCount) charCount.textContent = `${currentLength}/600`;
            });
        });

        promptCards.forEach(card => {
            card.style.cursor = "pointer";
            card.addEventListener("click", () => {
                const promptTitle = card.querySelector(".prompt-card-label span").textContent.trim();
                handleSendMessage(promptTitle);
            });
        });
    }
});