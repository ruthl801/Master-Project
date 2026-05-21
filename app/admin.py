from django.contrib import admin
from .models import Student  # Import your Student model

@admin.register(Student)
class StudentAdmin(admin.ModelAdmin):
    # Columns that will show up as a spreadsheet grid in the admin dashboard
    list_display = ('card_id', 'full_name', 'grade', 'email', 'status')
    
    # Adds a search bar at the top to instantly search students by name or Card ID
    search_fields = ('full_name', 'card_id', 'email')
    
    # Adds a filter sidebar on the right to drill down by registration status
    list_filter = ('status', 'domain')
    
    # Optional: Groups fields neatly when clicking into an individual student's profile
    fieldsets = (
        ('Core Identity', {
            'fields': ('card_id', 'full_name', 'grade')
        }),
        ('Credentials & Status', {
            'fields': ('email', 'password', 'status')
        }),
        ('Attachments & Meta', {
            'fields': ('documents', 'domain')
        }),
    )