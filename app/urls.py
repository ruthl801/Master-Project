from django.urls import path
from . import views

urlpatterns = [
     path('', views.home, name='home'),
    path('application/', views.application_view, name='application'),
    path('api/verify-card/', views.verify_card_id, name='verify_card'),
    path('api/send-otp/', views.send_verification_email, name='send_otp'),
    path('api/verify-otp/', views.verify_otp_token, name='verify_otp'),
    path('api/finalize/', views.finalize_application, name='finalize'),
    path('api/login-checkpoint/', views.student_login_checkpoint, name='login_checkpoint'),
    path('specialties/', views.specialties_catalog, name='specialties'),
    # Baseline dashboard template path
    path('orientation/', views.ai_advisor, name='orientation'),
    
    # Secure Gemini proxy channel routing point
    path('orientation/api/', views.ai_advisor_api, name='orientation_api'),
]