from django.db import models

class Student(models.Model):
    # Your existing fields (e.g., card_id, full_name, grade, email, password, documents)
    card_id = models.CharField(max_length=50, unique=True)
    full_name = models.CharField(max_length=150, blank=True, null=True)
    grade = models.FloatField(blank=True, null=True)
    email = models.EmailField(blank=True, null=True)
    password = models.CharField(max_length=255, blank=True, null=True)
    documents = models.FileField(upload_to='student_docs/', blank=True, null=True)
    
    # NEW SECURITY & METADATA FIELDS
    STATUS_CHOICES = [
        ('PENDING', 'Pending Registration'),
        ('APPLIED', 'Application Submitted'),
    ]
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='PENDING')
    domain = models.CharField(max_length=100, blank=True, null=True) # Reserved for later use

    def __str__(self):
        return f"{self.full_name or 'Unregistered Student'} ({self.card_id})"