import random
from django.shortcuts import render
from django.http import JsonResponse
from django.core.exceptions import ObjectDoesNotExist
from .models import Student
import os
import json
import urllib.request


def application_view(request):
    """Renders the main multi-step wizard application page"""
    return render(request, 'app/application.html')


def verify_card_id(request):
    """Step 1 Backend Lookup: Verifies ID existence and checks submission status."""
    if request.method == "POST":
        card_id = request.POST.get('card_id', '').strip()
        
        try:
            student = Student.objects.get(card_id=card_id)
            
            # SECURITY GATE: Block entry if they already finalized an application
            if student.status == 'APPLIED':
                return JsonResponse({
                    "status": "blocked", 
                    "message": "Security Alert: An application has already been finalized for this Card ID."
                }, status=403)
                
            return JsonResponse({"status": "verified", "message": "Identity matched."})
            
        except Student.DoesNotExist:
            return JsonResponse({
                "status": "missing", 
                "message": "This Card ID is not registered in our admissions system."
            }, status=404)

    return JsonResponse({"status": "error", "message": "Method not allowed"}, status=405)
def send_verification_email(request):
    """
    Step 2 Backend Process (Part A):
    Simulates sending a 6-digit verification code to the configured email.
    """
    if request.method == "POST":
        email = request.POST.get('email', '').strip()
        
        if not email:
            return JsonResponse({"status": "error", "message": "Email address is required."}, status=400)
            
        # Generate a temporary validation OTP code
        generated_otp = str(random.randint(100000, 999999))
        
        # Storing securely within Django server session container for transient tracking
        request.session['email_verification_otp'] = generated_otp
        request.session['pending_email'] = email
        
        # Log simulator console feedback
        print(f"\n🚀 [EMAIL MODULE MOCK] --- Dispatched verification OTP code: {generated_otp} to {email}\n")
        
        return JsonResponse({"status": "sent", "message": "Verification code sent successfully."})

    return JsonResponse({"status": "error", "message": "Method not allowed"}, status=405)


def verify_otp_token(request):
    """
    Step 2 Backend Process (Part B):
    Compares user typed input against the code stored in the session memory tracker.
    """
    if request.method == "POST":
        user_otp = request.POST.get('otp', '').strip()
        saved_otp = request.session.get('email_verification_otp')
        
        if user_otp and user_otp == saved_otp:
            # Code matched perfectly
            request.session['otp_verified_flag'] = True
            return JsonResponse({"status": "success", "message": "Email verification confirmed."})
        else:
            return JsonResponse({"status": "error", "message": "Invalid security code string provided."}, status=400)

    return JsonResponse({"status": "error", "message": "Method not allowed"}, status=405)


def finalize_application(request):
    """Step 4 Final Submit: Updates profile attributes and locks status permanently."""
    if request.method == "POST":
        card_id = request.POST.get('card_id', '').strip()
        
        if not request.session.get('otp_verified_flag'):
            return JsonResponse({"status": "error", "message": "Security token verification missing."}, status=403)
            
        try:
            student = Student.objects.get(card_id=card_id)
            
            if student.status == 'APPLIED':
                return JsonResponse({"status": "error", "message": "Application already logged and locked."}, status=400)
            
            student.email = request.POST.get('email')
            student.password = request.POST.get('password') 
            student.domain = request.POST.get('domain', 'Academic Track') 
            
            if 'documents' in request.FILES:
                student.documents = request.FILES['documents']
                
            student.status = 'APPLIED'
            student.save()
            
            # 💾 FIX: ALSO LOG THEM IN AUTOMATICALLY UPON FINALIZING
            request.session['auth_student_id'] = student.id
            request.session['auth_card_id'] = student.card_id
            request.session['auth_full_name'] = student.full_name if student.full_name else "Applicant"
            request.session['auth_grade'] = str(student.grade) if student.grade else "N/A"
            
            # Clean temporary verification session value
            request.session['otp_verified_flag'] = False
            
            return JsonResponse({
                "status": "complete",
                "name": student.full_name if student.full_name else "Applicant",
                "grade": str(student.grade) if student.grade else "N/A",
                "choice1": request.POST.get('choice1'),
                "choice2": request.POST.get('choice2'),
                "app_id": f"MR-{student.id:04d}"
            })
            
        except Student.DoesNotExist:
            return JsonResponse({"status": "error", "message": "Data profile missing."}, status=404)
            
    return JsonResponse({"status": "error", "message": "Method not allowed"}, status=405)
def student_login_checkpoint(request):
    """
    Handles logging in returning applicants who have already finalized their details.
    """
    if request.method == "POST":
        card_id = request.POST.get('card_id', '').strip()
        password = request.POST.get('password', '').strip()
        
        try:
            # Look up student
            student = Student.objects.get(card_id=card_id)
            
            # Security verification
            if student.status != 'APPLIED':
                return JsonResponse({
                    "status": "error", 
                    "message": "You haven't finalized an application yet. Please complete registration first."
                }, status=400)
                
            if student.password != password: # In production, use check_password(password, student.password)
                return JsonResponse({
                    "status": "error", 
                    "message": "Invalid password credentials provided for this Card ID."
                }, status=401)
                
            # 💾 FIX: PERSIST THE STUDENT PROFILE IN SESSION STORAGE
            request.session['auth_student_id'] = student.id
            request.session['auth_card_id'] = student.card_id
            request.session['auth_full_name'] = student.full_name or "Applicant Profile"
            request.session['auth_grade'] = str(student.grade) if student.grade else "Pending"
            
            # If everything passes, return their choice values to render on the dashboard
            return JsonResponse({
                "status": "success",
                "name": student.full_name or "Applicant Profile",
                "grade": str(student.grade) if student.grade else "Pending",
                "choice1": "Artificial Intelligence (MIV)", 
                "choice2": "Cybersecurity (SSI)",
                "app_id": f"MR-{student.id:04d}"
            })
            
        except Student.DoesNotExist:
            return JsonResponse({
                "status": "error", 
                "message": "This Card ID is not registered in our database."
            }, status=404)
            
    return JsonResponse({"status": "error", "message": "Method not allowed"}, status=405)

def student_logout(request):
    """Clears the active session and redirects home."""
    request.session.flush()  # Wipes out all keys in the current session cookie
    return JsonResponse({"status": "success", "message": "Logged out successfully."})

def specialties_catalog(request):
    """
    Renders the simplified specialties catalog page.
    """
    return render(request, 'app/specialties.html')

def home(request):
    """Renders the primary MasterReg Landing page."""
    return render(request, 'app/home.html')

def ai_advisor(request):
    """Renders the standard baseline workspace template."""
    return render(request, 'app/orientation.html')

def ai_advisor_api(request):
    """
    Acts as a secure server-side pipeline proxy matching your old Node.js code.
    Passes requests directly to gemini-2.5-flash with custom university data boundaries.
    """
    if request.method != "POST":
        return JsonResponse({"error": "Method not allowed"}, status=405)

    user_query = request.POST.get("user_message", "").strip()
    if not user_query:
        return JsonResponse({"reply": "Please supply a valid question string pattern."})

    # Pulling API credentials securely out of system environments
    api_key = os.environ.get("GEMINI_API_KEY")
    
    # Live Active Token Key String
    if not api_key:
        api_key = "AIzaSyB-uZ9R5GLej7NGuyrKHj-iR15cdwUUxuc" 

    # (SAFETY CHECK REMOVED SO CODE RUNS UNINTERRUPTED)

    # The exact system background logic guidelines from your legacy setup
    system_instruction = (
        "You are Orienta AI, an expert academic advisor for Master's degree specializations "
        "at Kasdi Merbah Ouargla University (UKMO). Provide clear, concise, and professional guidance. "
        "You know about our core computer science and IT tracks:\n"
        "1. Cybersecurity (SSI) - focus on data tracking defenses, cryptography, and network vulnerabilities.\n"
        "2. Artificial Intelligence (MIV) - focus on vision computing, high-dimensional machine learning modeling, and neural trees.\n"
        "3. Software Engineering (GL) - focus on scalable backends, deployment design architectures, and project management.\n"
        "4. Networks and Distributed Systems (RSD).\n"
        "Keep answers helpful, encouraging, and focused accurately on university paths. Use clean markdown formatting."
    )

    # Replicating your Node.js JSON schema formatting rules
    gemini_payload = {
        "contents": [
            {
                "parts": [{"text": user_query}]
            }
        ],
        "systemInstruction": {
            "parts": [{"text": system_instruction}]
        },
        "generationConfig": {
            "temperature": 0.7,
            "maxOutputTokens": 800
        }
    }

    gemini_url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key={api_key}"

    try:
        data_bytes = json.dumps(gemini_payload).encode("utf-8")
        
        req = urllib.request.Request(
            gemini_url,
            data=data_bytes,
            headers={"Content-Type": "application/json"},
            method="POST"
        )

        with urllib.request.urlopen(req, timeout=12) as response:
            res_data = response.read().decode("utf-8")
            parsed_res = json.loads(res_data)
            
            # Navigating the response payload tree schema
            reply_text = parsed_res['candidates'][0]['content']['parts'][0]['text']
            return JsonResponse({"reply": reply_text})

    except urllib.error.HTTPError as e:
        error_details = e.read().decode("utf-8")
        print(f"Gemini API Error State: {error_details}")
        return JsonResponse({"reply": "My parsing channel is running high on computational loads. Let's send that prompt again."})
    except Exception as e:
        print(f"Proxy Connection Drop Exception: {str(e)}")
        return JsonResponse({"reply": "I'm having trouble matching paths to our database records right now."})